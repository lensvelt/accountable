"""What a change of stage does. (R17-R25)"""

from datetime import date
from itertools import permutations

import pytest

from backend import clock

USUAL = {
    "New": 10,
    "Qualified": 25,
    "Proposal": 50,
    "Negotiation": 75,
    "Won": 100,
    "Lost": 0,
}
CLOSED = ("Won", "Lost")
TODAY = "2026-03-15"


def by_form(api, deal, stage):
    api.patch(f"/deals/{deal['id']}", stage=stage)


def by_board(api, deal, stage):
    api.move(deal, stage)


@pytest.mark.parametrize("how", [by_form, by_board])
@pytest.mark.parametrize(("before", "after"), list(permutations(USUAL, 2)))
def test_every_move(api, how, before, after):
    closing = "2026-02-10" if before in CLOSED else "2026-05-01"
    deal = api.deal(stage=before, close_date=closing)
    how(api, deal, after)
    moved = api.get(f"/deals/{deal['id']}")

    assert moved["stage"] == after
    assert moved["probability"] == USUAL[after]
    if after in CLOSED:
        assert moved["close_date"] == TODAY
    elif before in CLOSED:
        assert moved["close_date"] is None
    else:
        assert moved["close_date"] == closing
    assert moved["lost_from_stage"] == (before if after == "Lost" else None)

    [entry] = api.timeline("deals", deal)
    assert entry["type"] == "stage_change"
    assert entry["description"] == f"Moved from {before} to {after}"


def test_every_new_deal_gets_the_usual_figures_and_no_entry(api):
    for stage, probability in USUAL.items():
        deal = api.deal(stage=stage)
        assert deal["probability"] == probability
        assert deal["close_date"] == (TODAY if stage in CLOSED else None)
        assert deal["lost_from_stage"] is None
        assert api.timeline("deals", deal) == []


def test_a_probability_set_by_hand_lasts_until_the_stage_changes(api):
    deal = api.deal(stage="Proposal", probability=65)
    address = f"/deals/{deal['id']}"
    assert api.patch(address, name="Renamed")["probability"] == 65
    assert api.patch(address, stage="Proposal")["probability"] == 65
    api.move(deal, "Proposal", place=0)
    assert api.get(address)["probability"] == 65
    assert api.patch(address, stage="Negotiation")["probability"] == 75


def test_a_probability_can_be_chosen_with_the_new_stage(api):
    deal = api.deal()
    edited = api.patch(f"/deals/{deal['id']}", stage="Negotiation", probability=90)
    assert edited["probability"] == 90


@pytest.mark.parametrize(("stage", "probability"), [("Won", 100), ("Lost", 0)])
def test_closed_deals_keep_their_probability(api, stage, probability):
    deal = api.deal(stage=stage, probability=40)
    assert deal["probability"] == probability
    edited = api.patch(f"/deals/{deal['id']}", probability=40)
    assert edited["probability"] == probability


def test_sending_the_same_stage_is_not_a_change(api):
    deal = api.deal(stage="Won", close_date="2026-02-10")
    edited = api.patch(f"/deals/{deal['id']}", stage="Won", name="Renamed")
    assert edited["close_date"] == "2026-02-10"
    assert api.timeline("deals", deal) == []


def test_a_date_chosen_with_the_new_stage_is_used(api):
    deal = api.deal()
    address = f"/deals/{deal['id']}"
    assert api.patch(address, stage="Won", close_date="2026-03-01")["close_date"] == "2026-03-01"
    assert api.patch(address, stage="New", close_date="2026-07-01")["close_date"] == "2026-07-01"


@pytest.mark.parametrize("stage", CLOSED)
def test_a_closed_deal_needs_a_date_that_is_not_in_the_future(api, stage):
    deal = api.deal(stage=stage)
    address = f"/deals/{deal['id']}"
    for day in (None, "2026-03-16"):
        assert list(api.errors("PATCH", address, close_date=day)) == ["close_date"]
    assert api.patch(address, close_date=TODAY)["close_date"] == TODAY

    still_open = api.deal()
    for day in (None, "2026-03-16"):
        errors = api.errors("PATCH", f"/deals/{still_open['id']}", stage=stage, close_date=day)
        assert list(errors) == ["close_date"]
    assert api.get(f"/deals/{still_open['id']}")["stage"] == "New"
    assert api.timeline("deals", still_open) == []


def test_late_means_open_and_before_today(api):
    assert api.deal(close_date="2026-03-14")["late"] is True
    assert api.deal(close_date="2026-03-15")["late"] is False
    assert api.deal()["late"] is False
    assert api.deal(stage="Won", close_date="2026-03-14")["late"] is False
    assert api.deal(stage="Lost", close_date="2026-03-14")["late"] is False


@pytest.mark.parametrize(
    ("day", "due", "late"),
    [
        (date(2028, 3, 1), "2028-02-29", True),
        (date(2028, 2, 29), "2028-02-29", False),
        (date(2027, 1, 1), "2026-12-31", True),
        (date(2026, 12, 31), "2026-12-31", False),
    ],
)
def test_late_around_awkward_days(api, the_clock, day, due, late):
    the_clock.set(day)
    assert api.deal(close_date=due)["late"] is late


def test_today_is_this_computers_own_date(the_clock):
    from datetime import time

    for at in (time(0, 0), time(23, 59, 59)):
        the_clock.set(date(2026, 3, 31), at)
        assert clock.today() == date(2026, 3, 31)


def test_month_starts():
    assert clock.month_start(date(2026, 3, 31)) == date(2026, 3, 1)
    assert clock.month_start(date(2026, 3, 31), 1) == date(2026, 2, 1)
    assert clock.month_start(date(2026, 1, 1), 1) == date(2025, 12, 1)
    assert clock.month_start(date(2026, 12, 31), 11) == date(2026, 1, 1)
    assert clock.month_start(date(2026, 3, 15), 11) == date(2025, 4, 1)
