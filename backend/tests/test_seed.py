"""The sample data. (R49-R53)"""

from collections import Counter, defaultdict
from datetime import date, datetime, time

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from backend import seed
from backend.app import create_app
from backend.crm.tables import OPEN_STAGES, STAGES, activities, contacts, deals, organizations
from backend.db import Database, create_if_new
from backend.tests.conftest import Api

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
    create_if_new(settings.database_url, seed.fill)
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
    figures = Api(TestClient(app, base_url="http://localhost")).get("/dashboard")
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
            last = moves[deal["id"]][-1]["happened_at"].astimezone().date()
            assert last == deal["close_date"]
        if deal["stage"] == "Lost":
            assert deal["lost_from_stage"] == path[-2]
    assert Counter(len(path) for path in moves.values())


def test_the_same_day_gives_the_same_data(tmp_path, the_clock):
    copies = []
    for name in ("one", "two"):
        url = f"sqlite:///{(tmp_path / name).as_posix()}.db"
        create_if_new(url, seed.fill)
        copies.append(read(url))
    assert copies[0] == copies[1]


def test_an_emptied_app_stays_empty(settings):
    app = create_app(settings)
    api = Api(TestClient(app, base_url="http://localhost"))
    for kind in ("organizations", "contacts", "deals"):
        for record in api.get(f"/{kind}"):
            api.delete(f"/{kind}/{record['id']}")
    app.state.db.engine.dispose()
    assert not any(read(settings.database_url).values())
    again = create_app(settings)
    again.state.db.engine.dispose()
    assert not any(read(settings.database_url).values())


def test_a_reset_restores_everything_while_the_app_is_open(settings):
    app = create_app(settings)
    api = Api(TestClient(app, base_url="http://localhost"))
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
        create_if_new(settings.database_url, fail)
    assert not (tmp_path / "test.db").exists()
    assert create_if_new(settings.database_url, seed.fill)


def test_changes_survive_a_restart(settings):
    app = create_app(settings)
    added = Api(TestClient(app, base_url="http://localhost")).organization("Kept")
    app.state.db.engine.dispose()
    again = create_app(settings)
    api = Api(TestClient(again, base_url="http://localhost"))
    assert api.get(f"/organizations/{added['id']}")["name"] == "Kept"
    again.state.db.engine.dispose()


def test_just_after_midnight_still_works(settings, the_clock):
    the_clock.moment = datetime(2026, 3, 1, 0, 0, 5).astimezone()
    create_if_new(settings.database_url, seed.fill)
    assert all(
        a["happened_at"] <= the_clock.moment for a in read(settings.database_url)["activities"]
    )


def test_a_hosted_database_is_never_replaced_by_a_local_file(tmp_path, monkeypatch):
    """Without the library for it, this has to fail, not fill a file called "postgres"."""
    monkeypatch.chdir(tmp_path)
    with pytest.raises(Exception):  # noqa: B017 - which error depends on what is installed
        create_if_new("postgresql://nobody@127.0.0.1:1/postgres", seed.fill)
    assert list(tmp_path.iterdir()) == []
