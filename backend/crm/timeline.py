"""Timelines: what happened with a contact or deal, newest first."""

from typing import Any

from fastapi import APIRouter
from sqlalchemy import Connection, func, or_, select

from backend.crm import records
from backend.crm.tables import STAGE_CHANGE, activities, contacts, deals, organizations
from backend.db import Db

router = APIRouter(prefix="/api")


def entries():
    """Each activity and stage change, with the names of the record it is on."""
    organization = func.coalesce(deals.c.organization_id, contacts.c.organization_id)
    return (
        select(
            activities,
            deals.c.name.label("deal_name"),
            contacts.c.name.label("contact_name"),
            organizations.c.name.label("organization_name"),
        )
        .outerjoin(deals, deals.c.id == activities.c.deal_id)
        .outerjoin(contacts, contacts.c.id == activities.c.contact_id)
        .outerjoin(organizations, organizations.c.id == organization)
    )


def newest_first(query):
    return query.order_by(activities.c.happened_at.desc(), activities.c.id.desc())


def read_entries(connection: Connection, query) -> list[dict[str, Any]]:
    found = records.rows(connection, query)
    for entry in found:
        from_stage, to_stage = entry.pop("from_stage"), entry.pop("to_stage")
        if entry["type"] == STAGE_CHANGE:
            entry["description"] = f"Moved from {from_stage} to {to_stage}"
    return found


def timeline(connection: Connection, *conditions) -> list[dict[str, Any]]:
    return read_entries(connection, newest_first(entries().where(*conditions)))


@router.get("/contacts/{contact_id}/timeline")
def contact_timeline(contact_id: int, db: Db) -> list[dict[str, Any]]:
    """The contact's own activities, and those of every deal where they are the main contact."""
    with db.read() as connection:
        records.require(connection, contacts, contact_id)
        return timeline(
            connection,
            or_(activities.c.contact_id == contact_id, deals.c.main_contact_id == contact_id),
        )


@router.get("/deals/{deal_id}/timeline")
def deal_timeline(deal_id: int, db: Db) -> list[dict[str, Any]]:
    with db.read() as connection:
        records.require(connection, deals, deal_id)
        return timeline(connection, activities.c.deal_id == deal_id)
