"""The pipeline: what a change of stage does, the order of the cards, and the totals."""

from collections.abc import Mapping
from datetime import date
from typing import Annotated, Any

from fastapi import APIRouter
from sqlalchemy import Connection, bindparam, func, select

from backend import clock
from backend.crm import records
from backend.crm.tables import (
    CLOSED_STAGES,
    OPEN_STAGES,
    STAGE_CHANGE,
    STAGES,
    activities,
    deals,
    organizations,
)
from backend.db import Db
from backend.fields import FieldErrors, Form, choice, whole_number
from backend.sign_in import Person, SignedIn

router = APIRouter(prefix="/api")

Stage = Annotated[str, choice(STAGES, "Choose a stage from the list.")]


def is_late(stage: str, close_date: date | None, today: date) -> bool:
    return stage in OPEN_STAGES and close_date is not None and close_date < today


def apply_deal_rules(
    current: Mapping[str, Any] | None, changes: Mapping[str, Any], today: date
) -> tuple[dict[str, Any], dict[str, Any] | None]:
    """Everything that follows from adding, editing or moving a deal.

    `current` is the deal as it is, or None for a new one. `changes` holds only what was asked
    for, so a close date or probability in it was chosen by the salesperson. Returns the values
    to save, and the timeline entry to add if the stage changed.
    """
    stage = changes["stage"] if current is None or "stage" in changes else current["stage"]
    moved = current is not None and stage != current["stage"]
    arriving = current is None or moved
    values = dict(changes)

    if stage in CLOSED_STAGES:
        values["probability"] = STAGES[stage]
        if arriving:
            values.setdefault("close_date", today)
        if "close_date" in values:
            if values["close_date"] is None:
                raise FieldErrors(close_date=f"Enter the date the deal was {stage.lower()}.")
            if values["close_date"] > today:
                raise FieldErrors(close_date=f"A {stage.lower()} deal can't close in the future.")
    else:
        if arriving:
            values.setdefault("probability", STAGES[stage])
        if moved and current["stage"] in CLOSED_STAGES:
            values.setdefault("close_date", None)

    if not moved:
        return values, None
    values["lost_from_stage"] = current["stage"] if stage == "Lost" else None
    return values, {"type": STAGE_CHANGE, "from_stage": current["stage"], "to_stage": stage}


def record_stage_change(
    connection: Connection, deal_id: int, entry: dict[str, Any] | None, person: Person
) -> None:
    if entry:
        values = {**entry, "deal_id": deal_id, "happened_at": clock.now()}
        records.add(connection, activities, values, person)


def top_position(connection: Connection, stage: str) -> int:
    """A place above every card in the column."""
    first = connection.scalar(select(func.min(deals.c.position)).where(deals.c.stage == stage))
    return 0 if first is None else first - 1


def _column_order(connection: Connection, stage: str, without: int) -> list[int]:
    return list(
        connection.scalars(
            select(deals.c.id)
            .where(deals.c.stage == stage, deals.c.id != without)
            .order_by(deals.c.position, deals.c.id)
        )
    )


def _renumber(connection: Connection, order: list[int]) -> None:
    if order:
        connection.execute(
            deals.update()
            .where(deals.c.id == bindparam("deal"))
            .values(position=bindparam("place")),
            [{"deal": deal_id, "place": place} for place, deal_id in enumerate(order)],
        )


def totals(cards) -> dict[str, int]:
    """Whole dollars times a whole percentage is an exact number of cents."""
    return {
        "count": len(cards),
        "value": sum(card["value"] for card in cards),
        "expected_cents": sum(card["value"] * card["probability"] for card in cards),
    }


def pipeline_view(connection: Connection) -> dict[str, Any]:
    today = clock.today()
    columns: dict[str, list[dict[str, Any]]] = {stage: [] for stage in STAGES}
    query = (
        select(
            deals.c.id,
            deals.c.name,
            organizations.c.name.label("organization_name"),
            deals.c.stage,
            deals.c.value,
            deals.c.probability,
            deals.c.close_date,
        )
        .outerjoin(organizations, organizations.c.id == deals.c.organization_id)
        .order_by(deals.c.position, deals.c.id)
    )
    for card in records.rows(connection, query):
        card["late"] = is_late(card["stage"], card["close_date"], today)
        columns[card["stage"]].append(card)
    return {
        "columns": [
            {"stage": stage, **totals(cards), "deals": cards} for stage, cards in columns.items()
        ],
        "open": totals([card for stage in OPEN_STAGES for card in columns[stage]]),
    }


class Move(Form):
    stage: Stage
    place: Annotated[int, whole_number(0, 1_000_000_000, "Choose a place in the column.")]


@router.get("/pipeline")
def view_pipeline(db: Db) -> dict[str, Any]:
    with db.read() as connection:
        return pipeline_view(connection)


@router.post("/deals/{deal_id}/move")
def move_deal(deal_id: int, body: Move, db: Db, person: SignedIn) -> dict[str, Any]:
    """`place` counts from 0 at the top, after the card has been lifted out of its column."""
    with db.write() as connection:
        deal = records.require(connection, deals, deal_id)
        if body.stage != deal["stage"]:
            values, entry = apply_deal_rules(deal, {"stage": body.stage}, clock.today())
            records.change(connection, deals, deal_id, values, person)
            record_stage_change(connection, deal_id, entry, person)
            _renumber(connection, _column_order(connection, deal["stage"], without=deal_id))
        order = _column_order(connection, body.stage, without=deal_id)
        order.insert(body.place, deal_id)
        _renumber(connection, order)
        return pipeline_view(connection)
