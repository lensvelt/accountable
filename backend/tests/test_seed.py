"""The sample data, and putting it back. (R49-R53, R84, R86)"""

import json
from collections import Counter, defaultdict
from datetime import date, datetime, time

import pytest
from sqlalchemy import select

from backend import clock, seed
from backend.app import create_app
from backend.config import ROOT
from backend.crm.tables import OPEN_STAGES, STAGES, activities, contacts, deals, organizations
from backend.db import Database, DatabaseProblem, prepare
from backend.sign_in import name_of
from backend.tests.conftest import Api, open_client

DAYS = [date(2026, 10, 14), date(2026, 3, 1), date(2026, 12, 31), date(2028, 2, 29)]
TABLES = (organizations, contacts, deals, activities)


def read(url):
    database = Database(url)
    with database.read() as connection:
        found = {
            table.name: [dict(row) for row in connection.execute(select(table)).mappings()]
            for table in TABLES
        }
    database.engine.dispose()
    return found


@pytest.fixture(params=DAYS, ids=str)
def sample(request, the_clock, settings):
    the_clock.set(request.param, time(10, 30))
    prepare(settings.database_url, seed.fill)
    return request.param, read(settings.database_url), settings


def test_amounts_and_addresses(sample):
    _, data, _ = sample
    logged = [a for a in data["activities"] if a["type"] != "stage_change"]
    assert len(data["organizations"]) == 24
    assert len({o["industry"] for o in data["organizations"]}) >= 8
    assert (len(data["contacts"]), len(data["deals"]), len(logged)) == (60, 70, 150)
    assert {c["status"] for c in data["contacts"]} == {"Lead", "Qualified", "Customer"}
    assert {d["stage"] for d in data["deals"]} == set(STAGES)
    assert all(c["email"].endswith(".example.com") for c in data["contacts"])
    assert all(o["website"].endswith(".example.com") for o in data["organizations"])


def test_dates_suit_the_day(sample):
    today, data, settings = sample
    app = create_app(settings)
    figures = Api(open_client(app)).get("/dashboard")
    app.state.db.engine.dispose()
    assert all(month["deals"] > 0 for month in figures["months"])
    assert 4 <= figures["late_deals"] <= 6
    due = [(date.fromisoformat(f["follow_up_date"]) - today).days for f in figures["follow_ups"]]
    assert any(days < 0 for days in due)
    assert any(0 <= days <= 7 for days in due)

    still_open = [d for d in data["deals"] if d["stage"] in OPEN_STAGES and d["close_date"]]
    assert sum(0 <= (d["close_date"] - today).days <= 92 for d in still_open) >= 15
    assert sum(d["stage"] == "Lost" for d in data["deals"]) >= 5


def test_nothing_happens_in_the_future(sample, the_clock):
    today, data, _ = sample
    assert all(a["happened_at"] <= the_clock.moment for a in data["activities"])
    closed = [d for d in data["deals"] if d["stage"] not in OPEN_STAGES]
    assert all(d["close_date"] <= today for d in closed)


def test_stage_histories_make_sense(sample):
    _, data, _ = sample
    moves = defaultdict(list)
    for entry in sorted(data["activities"], key=lambda a: (a["happened_at"], a["id"])):
        if entry["type"] == "stage_change":
            moves[entry["deal_id"]].append(entry)
    for deal in data["deals"]:
        path = ["New"]
        for move in moves[deal["id"]]:
            assert move["from_stage"] == path[-1]
            assert move["happened_at"] > deal["created_at"]
            path.append(move["to_stage"])
        assert path[-1] == deal["stage"]
        if deal["stage"] not in OPEN_STAGES:
            last = moves[deal["id"]][-1]["happened_at"].astimezone(clock.ZONE).date()
            assert last == deal["close_date"]
        if deal["stage"] == "Lost":
            assert deal["lost_from_stage"] == path[-2]
    assert Counter(len(path) for path in moves.values())


def test_the_same_day_gives_the_same_data(tmp_path, the_clock):
    copies = []
    for name in ("one", "two"):
        url = f"sqlite:///{(tmp_path / name).as_posix()}.db"
        prepare(url, seed.fill)
        copies.append(read(url))
    assert copies[0] == copies[1]


def test_an_emptied_app_stays_empty(settings):
    app = create_app(settings)
    with app.state.db.write() as connection:
        for table in (organizations, contacts, deals):
            connection.execute(table.delete())
    app.state.db.engine.dispose()
    assert not any(read(settings.database_url).values())
    again = create_app(settings)
    again.state.db.engine.dispose()
    assert not any(read(settings.database_url).values())


def test_a_reset_restores_everything_while_the_app_is_open(settings):
    app = create_app(settings)
    api = Api(open_client(app))
    old = api.get("/deals")[0]
    api.delete(f"/deals/{old['id']}")
    api.organization("Mine")

    seed.reset(settings.database_url)

    assert len(api.get("/deals")) == 70
    assert "Mine" not in [o["name"] for o in api.get("/organizations")]
    assert all(deal["id"] > old["id"] for deal in api.get("/deals"))  # Old links stay dead.
    app.state.db.engine.dispose()


def test_a_reset_creates_a_missing_database(settings):
    seed.reset(settings.database_url)
    assert len(read(settings.database_url)["deals"]) == 70


def test_an_interrupted_first_start_leaves_nothing_behind(settings, tmp_path):
    def fail(connection):
        seed.fill(connection)
        raise KeyboardInterrupt

    with pytest.raises(KeyboardInterrupt):
        prepare(settings.database_url, fail)
    assert not (tmp_path / "test.db").exists()
    assert prepare(settings.database_url, seed.fill)


def test_changes_survive_a_restart(settings):
    app = create_app(settings)
    added = Api(open_client(app)).organization("Kept")
    app.state.db.engine.dispose()
    again = create_app(settings)
    api = Api(open_client(again))
    assert api.get(f"/organizations/{added['id']}")["name"] == "Kept"
    again.state.db.engine.dispose()


def test_just_after_midnight_still_works(settings, the_clock):
    the_clock.moment = datetime(2026, 3, 1, 0, 0, 5, tzinfo=clock.ZONE)
    prepare(settings.database_url, seed.fill)
    assert all(
        a["happened_at"] <= the_clock.moment for a in read(settings.database_url)["activities"]
    )


def test_sample_records_were_added_by_the_three_colleagues(settings):
    """They match the people who can sign in to the local copy."""
    prepare(settings.database_url, seed.fill)
    people = json.loads((ROOT / "stand-in" / "people.json").read_text())
    assert sorted(people["emails"]) == sorted(seed.COLLEAGUES)
    assert [name_of(email) for email in seed.COLLEAGUES] == [
        "Nina Hart",
        "Sam Okoye",
        "Tessa Vale",
    ]
    for rows in read(settings.database_url).values():
        assert {row["created_by"] for row in rows} == set(seed.COLLEAGUES)
        assert {row["updated_by"] for row in rows} == set(seed.COLLEAGUES)


def test_a_sample_deals_last_move_is_its_last_change(settings):
    prepare(settings.database_url, seed.fill)
    data = read(settings.database_url)
    moves = {}
    for entry in data["activities"]:
        if entry["type"] == "stage_change":
            latest = moves.get(entry["deal_id"], entry)
            moves[entry["deal_id"]] = max(entry, latest, key=lambda move: move["happened_at"])
    for deal in data["deals"]:
        move = moves.get(deal["id"])
        assert deal["updated_at"] == (move["happened_at"] if move else deal["created_at"])
        assert deal["updated_by"] == (move["created_by"] if move else deal["created_by"])


SHARED = "postgresql://team:top-secret@db.example.com:5432/postgres"


def run_reset(monkeypatch, url, *options):
    monkeypatch.setenv("DATABASE_URL", url)
    monkeypatch.setenv("SUPABASE_URL", "http://127.0.0.1:1")
    monkeypatch.setattr("sys.argv", ["seed", *options])
    seed.main()


@pytest.fixture
def resets(monkeypatch):
    done = []
    monkeypatch.setattr(seed, "reset", done.append)
    return done


def test_the_local_reset_refuses_postgres(monkeypatch, resets):
    with pytest.raises(SystemExit, match="only for the local copy"):
        run_reset(monkeypatch, SHARED)
    assert resets == []


def test_the_local_reset_needs_no_typing(monkeypatch, settings, capsys):
    run_reset(monkeypatch, settings.database_url)
    assert "sample data" in capsys.readouterr().out
    assert len(read(settings.database_url)["deals"]) == 70


@pytest.mark.parametrize("typed", ["", "yes", "Wipe", "wipe it", None])
def test_the_shared_reset_stops_unless_wipe_is_typed(monkeypatch, resets, capsys, typed):
    def answer(_question):
        if typed is None:
            raise EOFError  # Nobody is there to type.
        return typed

    monkeypatch.setattr("builtins.input", answer)
    with pytest.raises(SystemExit, match="Nothing has changed"):
        run_reset(monkeypatch, SHARED, "--shared")
    assert resets == []
    said = capsys.readouterr().out
    assert "whole team's shared data" in said
    assert "db.example.com" in said
    assert "top-secret" not in said


def test_the_shared_reset_goes_ahead_once_wipe_is_typed(monkeypatch, settings):
    monkeypatch.setattr("builtins.input", lambda _question: "wipe")
    run_reset(monkeypatch, settings.database_url, "--shared")
    assert len(read(settings.database_url)["deals"]) == 70


@pytest.mark.parametrize("url", ["mysql://nobody@127.0.0.1/data", "sqlite://", "nonsense"])
def test_an_address_of_another_kind_is_refused(tmp_path, monkeypatch, url):
    """It must not fill a local file instead."""
    monkeypatch.chdir(tmp_path)
    with pytest.raises(DatabaseProblem, match="should start with postgresql://"):
        prepare(url, seed.fill)
    assert list(tmp_path.iterdir()) == []
