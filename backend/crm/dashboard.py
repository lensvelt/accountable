"""Every figure on the dashboard."""

from datetime import date
from typing import Any

from fastapi import APIRouter
from sqlalchemy import Connection, select

from backend import clock
from backend.crm import records
from backend.crm.activities import is_open_follow_up
from backend.crm.pipeline import is_late, totals
from backend.crm.tables import OPEN_STAGES, activities, deals
from backend.crm.timeline import entries, newest_first, read_entries
from backend.db import Db

router = APIRouter(prefix="/api/dashboard")

MONTHS = 12
RECENT = 10
FUNNEL_STAGES = (*OPEN_STAGES, "Won")


def _months(won: list[dict[str, Any]], today: date) -> list[dict[str, Any]]:
    """Revenue and deals won in each month, oldest first. Quiet months show as zero."""
    months = {
        clock.month_start(today, back): {"revenue": 0, "deals": 0}
        for back in reversed(range(MONTHS))
    }
    for deal in won:
        month = months[clock.month_start(deal["close_date"])]
        month["revenue"] += deal["value"]
        month["deals"] += 1
    return [{"month": start, **figures} for start, figures in months.items()]


def _furthest_stage(deal: dict[str, Any]) -> str:
    if deal["stage"] != "Lost":
        return deal["stage"]
    # A deal created as Lost is known only to have started.
    lost_from = deal["lost_from_stage"] or "New"
    return "Negotiation" if lost_from == "Won" else lost_from


def _funnel(counted: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """The value that reached each stage, whatever happened to it afterwards."""
    reached = [0] * len(FUNNEL_STAGES)
    for deal in counted:
        for place in range(FUNNEL_STAGES.index(_furthest_stage(deal)) + 1):
            reached[place] += deal["value"]
    return [{"stage": s, "value": v} for s, v in zip(FUNNEL_STAGES, reached, strict=True)]


def dashboard(connection: Connection) -> dict[str, Any]:
    today = clock.today()
    first_day = clock.month_start(today, MONTHS - 1)
    every_deal = records.rows(
        connection,
        select(
            deals.c.stage,
            deals.c.lost_from_stage,
            deals.c.value,
            deals.c.probability,
            deals.c.close_date,
        ),
    )
    open_deals = [deal for deal in every_deal if deal["stage"] in OPEN_STAGES]
    closed = [
        deal
        for deal in every_deal
        if deal["stage"] not in OPEN_STAGES and first_day <= deal["close_date"] <= today
    ]
    follow_ups = read_entries(
        connection,
        entries()
        .where(*is_open_follow_up())
        .order_by(activities.c.follow_up_date, activities.c.happened_at, activities.c.id),
    )
    return {
        "today": today,
        "months": _months([deal for deal in closed if deal["stage"] == "Won"], today),
        "open_stages": [
            {"stage": stage, **totals([deal for deal in open_deals if deal["stage"] == stage])}
            for stage in OPEN_STAGES
        ],
        "open": totals(open_deals),
        "funnel": _funnel(open_deals + closed),
        "late_deals": sum(is_late(d["stage"], d["close_date"], today) for d in open_deals),
        "overdue_follow_ups": sum(entry["follow_up_date"] < today for entry in follow_ups),
        "follow_ups": follow_ups,
        "recent": read_entries(connection, newest_first(entries()).limit(RECENT)),
    }


@router.get("")
def view_dashboard(db: Db) -> dict[str, Any]:
    with db.read() as connection:
        return dashboard(connection)
