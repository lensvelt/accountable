"""The board. (R28-R33)"""

import pytest

from backend.crm import pipeline


@pytest.fixture
def column(api):
    """Four cards in New. Each new deal goes to the top, so the last added is first."""
    return {name: api.deal(name) for name in ("D", "C", "B", "A")}


def test_new_deals_go_to_the_top(api, column):
    assert api.names("New") == ["A", "B", "C", "D"]


@pytest.mark.parametrize(
    ("place", "order"),
    [
        (0, ["B", "A", "C", "D"]),
        (1, ["A", "B", "C", "D"]),
        (2, ["A", "C", "B", "D"]),
        (3, ["A", "C", "D", "B"]),
        (99, ["A", "C", "D", "B"]),
    ],
)
def test_moving_within_a_column(api, column, place, order):
    api.patch(f"/deals/{column['B']['id']}", close_date="2026-05-01", probability=35)
    api.move(column["B"], "New", place)
    assert api.names("New") == order
    deal = api.get(f"/deals/{column['B']['id']}")
    assert (deal["probability"], deal["close_date"]) == (35, "2026-05-01")
    assert api.timeline("deals", column["B"]) == []


@pytest.mark.parametrize(
    ("place", "order"), [(0, ["B", "X", "Y"]), (1, ["X", "B", "Y"]), (2, ["X", "Y", "B"])]
)
def test_moving_to_another_column(api, column, place, order):
    api.deal("Y", stage="Proposal")
    api.deal("X", stage="Proposal")
    api.move(column["B"], "Proposal", place)
    assert api.names("Proposal") == order
    assert api.names("New") == ["A", "C", "D"]


def test_moving_to_an_empty_column_and_back(api, column):
    api.move(column["C"], "Lost", 5)
    assert api.names("Lost") == ["C"]
    api.move(column["C"], "New", 1)
    assert api.names("New") == ["A", "C", "B", "D"]


def test_a_stage_changed_in_the_form_goes_to_the_top(api, column):
    for name in ("C", "A"):
        api.patch(f"/deals/{column[name]['id']}", stage="Qualified")
    assert api.names("Qualified") == ["A", "C"]


def test_a_move_returns_the_whole_board(api, column):
    assert api.move(column["A"], "Won") == api.get("/pipeline")


def test_totals(api):
    api.deal(value=101, probability=33)
    api.deal(value=10_000, stage="Negotiation", probability=80)
    api.deal(value=5_000, stage="Won")
    api.deal(value=7_000, stage="Lost")
    board = api.get("/pipeline")
    figures = {
        c["stage"]: (c["count"], c["value"], c["expected_cents"]) for c in board["columns"]
    }
    assert figures == {
        "New": (1, 101, 3_333),
        "Qualified": (0, 0, 0),
        "Proposal": (0, 0, 0),
        "Negotiation": (1, 10_000, 800_000),
        "Won": (1, 5_000, 500_000),
        "Lost": (1, 7_000, 0),
    }
    assert list(figures) == ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]
    assert board["open"] == {"count": 2, "value": 10_101, "expected_cents": 803_333}


def test_cards_show_what_they_need(api):
    api.deal(close_date="2026-03-14")
    [card] = api.column("New")["deals"]
    assert card["organization_name"] == "Northwind Supply"
    assert card["late"] is True


@pytest.mark.parametrize("body", [{"stage": "Won", "place": -1}, {"stage": "Maybe", "place": 0}])
def test_invalid_moves_are_refused(api, column, body):
    assert api.errors("POST", f"/deals/{column['A']['id']}/move", **body)


def test_a_failure_halfway_changes_nothing(api, client, column, monkeypatch):
    before = api.get("/pipeline")

    def fail(*_):
        raise RuntimeError("the disk is full")

    monkeypatch.setattr(pipeline, "_renumber", fail)
    reply = client.post(f"/api/deals/{column['B']['id']}/move", json={"stage": "Won", "place": 0})
    assert reply.status_code == 500
    assert api.get("/pipeline") == before
    assert api.timeline("deals", column["B"]) == []
