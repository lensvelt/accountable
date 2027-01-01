"""Deals: the potential sales."""

from typing import Any

from fastapi import APIRouter
from sqlalchemy import Connection, select

from backend import clock
from backend.crm import records
from backend.crm.activities import activity_impact
from backend.crm.pipeline import (
    Stage,
    apply_deal_rules,
    is_late,
    record_stage_change,
    top_position,
)
from backend.crm.tables import (
    MAX_VALUE,
    STAGE_CHANGE,
    activities,
    contacts,
    deals,
    organizations,
)
from backend.db import Db
from backend.fields import (
    FieldErrors,
    Form,
    OptionalDate,
    record_id,
    required_text,
    whole_number,
)

router = APIRouter(prefix="/api/deals")

Name = required_text(200, "Enter the deal's name.")
Value = whole_number(0, MAX_VALUE, f"Enter whole dollars, from 0 to {MAX_VALUE:,}.")


class DealChanges(Form):
    name: Name = None
    organization_id: record_id("Choose an organization from the list.") = None
    main_contact_id: record_id("Choose a contact from the list.") = None
    stage: Stage = "New"
    value: Value = None
    probability: whole_number(0, 100, "Enter a whole number from 0 to 100.") = None
    close_date: OptionalDate = None


class NewDeal(DealChanges):
    name: Name
    organization_id: record_id("Choose an organization from the list.")
    value: Value


def deal_list(connection: Connection, *conditions):
    today = clock.today()
    query = (
        select(
            deals,
            organizations.c.name.label("organization_name"),
            contacts.c.name.label("main_contact_name"),
        )
        .outerjoin(organizations, organizations.c.id == deals.c.organization_id)
        .outerjoin(contacts, contacts.c.id == deals.c.main_contact_id)
        .where(*conditions)
        .order_by(deals.c.close_date.is_(None), deals.c.close_date, deals.c.id)
    )
    return [
        {**deal, "late": is_late(deal["stage"], deal["close_date"], today)}
        for deal in records.rows(connection, query)
    ]


def _view(connection, deal_id: int):
    records.require(connection, deals, deal_id)
    [deal] = deal_list(connection, deals.c.id == deal_id)
    return deal


def _check_links(connection, current, values) -> None:
    errors = {}
    if "organization_id" in values:
        organization_id = values["organization_id"]
        if organization_id is None:
            # Blank is allowed only if the organization was already gone.
            if current is None or current["organization_id"] is not None:
                errors["organization_id"] = "Choose an organization."
        elif not records.exists(connection, organizations, organization_id):
            errors["organization_id"] = "That organization no longer exists. Choose another."
    contact_id = values.get("main_contact_id")
    if contact_id and not records.exists(connection, contacts, contact_id):
        errors["main_contact_id"] = "That contact no longer exists. Choose another."
    if errors:
        raise FieldErrors(**errors)


@router.get("")
def list_deals(db: Db) -> list[dict[str, Any]]:
    with db.read() as connection:
        return deal_list(connection)


@router.post("", status_code=201)
def add_deal(body: NewDeal, db: Db) -> dict[str, Any]:
    asked = {"stage": body.stage, **body.sent()}
    with db.write() as connection:
        _check_links(connection, None, asked)
        values, _ = apply_deal_rules(None, asked, clock.today())
        values["position"] = top_position(connection, values["stage"])
        return _view(connection, records.add(connection, deals, values))


@router.get("/{deal_id}")
def view_deal(deal_id: int, db: Db) -> dict[str, Any]:
    with db.read() as connection:
        return _view(connection, deal_id)


@router.patch("/{deal_id}")
def edit_deal(deal_id: int, body: DealChanges, db: Db) -> dict[str, Any]:
    asked = body.sent()
    with db.write() as connection:
        current = records.require(connection, deals, deal_id)
        _check_links(connection, current, asked)
        values, entry = apply_deal_rules(current, asked, clock.today())
        if entry:
            values["position"] = top_position(connection, values["stage"])
        records.change(connection, deals, deal_id, values)
        record_stage_change(connection, deal_id, entry)
        return _view(connection, deal_id)


@router.get("/{deal_id}/delete-impact")
def deal_delete_impact(deal_id: int, db: Db) -> dict[str, Any]:
    with db.read() as connection:
        deal = records.require(connection, deals, deal_id)
        first_month_shown = clock.month_start(clock.today(), 11)
        counts_as_won = deal["stage"] == "Won" and deal["close_date"] >= first_month_shown
        return {
            **activity_impact(connection, activities.c.deal_id == deal_id),
            "stage_changes": records.count(
                connection,
                activities,
                activities.c.deal_id == deal_id,
                activities.c.type == STAGE_CHANGE,
            ),
            # What the dashboard's past figures will lose, if anything.
            "won": {"value": deal["value"], "close_date": deal["close_date"]}
            if counts_as_won
            else None,
        }


@router.delete("/{deal_id}", status_code=204)
def delete_deal(deal_id: int, db: Db):
    with db.write() as connection:
        records.remove(connection, deals, deal_id)
