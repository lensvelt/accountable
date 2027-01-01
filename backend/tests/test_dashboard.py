"""The dashboard's figures, against an example worked out by hand in docs/plan.md. (R41-R48)"""

from datetime import date, timedelta

import pytest


@pytest.fixture
def worked_example(api, the_clock):
    """Today is 15 March 2026."""
    organization = api.organization()["id"]

    def deal(value, stage, **fields):
        return api.deal(value=value, stage=stage, organization_id=organization, **fields)

    deal(10_000, "New")
    deal(20_000, "Qualified")
    deal(30_000, "Proposal")
    deal(40_000, "Negotiation", probability=80, close_date="2026-03-14")

    deal(50_000, "Won", close_date="2026-03-01")
    deal(15_000, "Won", close_date="2026-02-28")
    deal(25_000, "Won", close_date="2025-04-01")
    deal(99_000, "Won", close_date="2025-03-31")

    def lose(value, lost_from, closed):
        api.patch(f"/deals/{deal(value, lost_from)['id']}", stage="Lost", close_date=closed)

    lose(12_000, "Proposal", "2026-01-10")
    deal(8_000, "Lost", close_date="2026-02-05")
    lose(5_000, "Won", "2026-03-02")
    lose(70_000, "Negotiation", "2025-03-31")
    return api.get("/dashboard")


def test_revenue_and_deals_won(worked_example):
    months = worked_example["months"]
    assert len(months) == 12
    assert months[0] == {"month": "2025-04-01", "revenue": 25_000, "deals": 1}
    assert months[10] == {"month": "2026-02-01", "revenue": 15_000, "deals": 1}
    assert months[11] == {"month": "2026-03-01", "revenue": 50_000, "deals": 1}
    assert sum(month["revenue"] for month in months) == 90_000
    assert sum(month["deals"] for month in months) == 3
    assert sum(month["revenue"] == 0 for month in months) == 9


def test_open_pipeline(worked_example):
    assert worked_example["open"] == {
        "count": 4,
        "value": 100_000,
        "expected_cents": 53_000_00,
    }
    assert worked_example["late_deals"] == 1
    assert [
        (s["stage"], s["count"], s["value"], s["expected_cents"])
        for s in worked_example["open_stages"]
    ] == [
        ("New", 1, 10_000, 1_000_00),
        ("Qualified", 1, 20_000, 5_000_00),
        ("Proposal", 1, 30_000, 15_000_00),
        ("Negotiation", 1, 40_000, 32_000_00),
    ]


def test_funnel(worked_example):
    assert worked_example["funnel"] == [
        {"stage": "New", "value": 215_000},
        {"stage": "Qualified", "value": 197_000},
        {"stage": "Proposal", "value": 177_000},
        {"stage": "Negotiation", "value": 135_000},
        {"stage": "Won", "value": 90_000},
    ]


def test_no_data_at_all(api):
    figures = api.get("/dashboard")
    assert len(figures["months"]) == 12
    assert all(month["revenue"] == month["deals"] == 0 for month in figures["months"])
    assert figures["open"] == {"count": 0, "value": 0, "expected_cents": 0}
    assert [stage["value"] for stage in figures["funnel"]] == [0] * 5
    assert figures["follow_ups"] == figures["recent"] == []
    assert figures["late_deals"] == figures["overdue_follow_ups"] == 0


@pytest.mark.parametrize(
    ("today", "first", "last"),
    [
        (date(2026, 12, 31), "2026-01-01", "2026-12-01"),
        (date(2027, 1, 1), "2026-02-01", "2027-01-01"),
        (date(2028, 2, 29), "2027-03-01", "2028-02-01"),
    ],
)
def test_the_twelve_months_around_awkward_days(api, the_clock, today, first, last):
    the_clock.set(today)
    months = [month["month"] for month in api.get("/dashboard")["months"]]
    assert (months[0], months[-1], len(months)) == (first, last, 12)


def test_follow_ups_overdue_first_then_by_date(api):
    contact = api.contact()
    for day in ("2026-03-20", "2026-03-15", "2026-03-10", "2026-03-14", None):
        api.post(
            "/activities",
            contact_id=contact["id"],
            description=f"Due {day}",
            follow_up_date=day,
        )
    figures = api.get("/dashboard")
    assert [f["follow_up_date"] for f in figures["follow_ups"]] == [
        "2026-03-10",
        "2026-03-14",
        "2026-03-15",
        "2026-03-20",
    ]
    assert figures["overdue_follow_ups"] == 2
    assert figures["follow_ups"][0]["contact_name"] == "Dana Reyes"

    api.patch(f"/activities/{figures['follow_ups'][0]['id']}", done=True)
    figures = api.get("/dashboard")
    assert figures["overdue_follow_ups"] == 1
    assert len(figures["follow_ups"]) == 3


def test_recent_activity_is_the_ten_latest(api, the_clock):
    organization = api.organization()
    contact = api.contact(organization_id=organization["id"])
    for number in range(11):
        api.post("/activities", contact_id=contact["id"], description=f"Note {number}")
        the_clock.forward(minutes=1)
    deal = api.deal(organization_id=organization["id"])
    api.move(deal, "Proposal")
    recent = api.get("/dashboard")["recent"]
    assert [entry["description"] for entry in recent] == [
        "Moved from New to Proposal",
        *[f"Note {number}" for number in range(10, 1, -1)],
    ]
    assert recent[0]["deal_name"] == "Warehouse refit"
    assert {entry["organization_name"] for entry in recent} == {"Northwind Supply"}


def test_a_deal_won_today_counts_at_once(api, the_clock):
    deal = api.deal(value=700)
    api.move(deal, "Won")
    assert api.get("/dashboard")["months"][-1]["revenue"] == 700
    the_clock.set(the_clock.moment.date() + timedelta(days=31))
    assert api.get("/dashboard")["months"][-2]["revenue"] == 700
