"""Deals: the potential sales."""

from typing import Annotated, Any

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
from backend.sign_in import SignedIn

router = APIRouter(prefix="/api/deals")

Name = Annotated[str | None, required_text(200, "Enter the deal's name.")]
Value = Annotated[
    int | None, whole_number(0, MAX_VALUE, f"Enter whole dollars, from 0 to {MAX_VALUE:,}.")
]
OrganizationId = Annotated[int | None, record_id("Choose an organization from the list.")]


class DealChanges(Form):
    name: Name = None
    organization_id: OrganizationId = None
    main_contact_id: Annotated[int | None, record_id("Choose a contact from the list.")] = None
    stage: Stage = "New"
    value: Value = None
    probability: Annotated[
        int | None, whole_number(0, 100, "Enter a whole number from 0 to 100.")
    ] = None
    close_date: OptionalDate = None


class NewDeal(DealChanges):
    name: Name
    organization_id: OrganizationId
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


def _link_errors(connection, current, values) -> dict[str, str]:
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
    return errors


def _checked(connection, form: type[Form], current, body: dict[str, Any]):
    """The values to save and any timeline entry, or a message for every wrong field at once."""
    errors = form.problems(body)
    # The fields that are right still go through the remaining checks.
    right = {name: value for name, value in body.items() if name not in errors}
    asked = DealChanges.model_validate(right).sent()
    if current is None:
        asked.setdefault("stage", "New")
    errors |= _link_errors(connection, current, asked)
    if "stage" not in errors:
        try:
            values, entry = apply_deal_rules(current, asked, clock.today())
        except FieldErrors as problem:
            errors |= problem.errors
    if errors:
        raise FieldErrors(errors)
    return values, entry


@router.get("")
def list_deals(db: Db) -> list[dict[str, Any]]:
    with db.read() as connection:
        return deal_list(connection)


@router.post("", status_code=201)
def add_deal(body: dict[str, Any], db: Db, person: SignedIn) -> dict[str, Any]:
    with db.write() as connection:
        values, _ = _checked(connection, NewDeal, None, body)
        values["position"] = top_position(connection, values["stage"])
        return _view(connection, records.add(connection, deals, values, person))


@router.get("/{deal_id}")
def view_deal(deal_id: int, db: Db) -> dict[str, Any]:
    with db.read() as connection:
        return _view(connection, deal_id)


@router.patch("/{deal_id}")
def edit_deal(deal_id: int, body: dict[str, Any], db: Db, person: SignedIn) -> dict[str, Any]:
    with db.write() as connection:
        current = records.require(connection, deals, deal_id)
        values, entry = _checked(connection, DealChanges, current, body)
        if entry:
            values["position"] = top_position(connection, values["stage"])
        records.change(connection, deals, deal_id, values, person)
        record_stage_change(connection, deal_id, entry, person)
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
