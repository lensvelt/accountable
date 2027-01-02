"""The search box in the top bar, which finds records by part of their name."""

from typing import Any

from fastapi import APIRouter
from sqlalchemy import Connection, Select, case, func, select

from backend.crm.tables import contacts, deals, organizations
from backend.db import Db, alphabetical

router = APIRouter(prefix="/api/search")

MOST_SHOWN = 5
LONGEST_NAME = 200

# What each kind shows under its names, to tell apart records with the same one.
ORGANIZATION_NAME = organizations.c.name.label("detail")
KINDS: dict[str, Select] = {
    "organizations": select(
        organizations.c.id, organizations.c.name, organizations.c.website.label("detail")
    ),
    "contacts": select(contacts.c.id, contacts.c.name, ORGANIZATION_NAME).outerjoin_from(
        contacts, organizations, organizations.c.id == contacts.c.organization_id
    ),
    "deals": select(deals.c.id, deals.c.name, ORGANIZATION_NAME).outerjoin_from(
        deals, organizations, organizations.c.id == deals.c.organization_id
    ),
}


def _find(connection: Connection, query: Select, text: str) -> dict[str, Any]:
    name = query.selected_columns.name
    lower_name = func.lower(name)
    starts_with_it = lower_name.startswith(text, autoescape=True)
    found = connection.execute(
        query.add_columns(func.count().over().label("total"))
        .where(lower_name.contains(text, autoescape=True))
        .order_by(case((starts_with_it, 0), else_=1), alphabetical(name), query.selected_columns.id)
        .limit(MOST_SHOWN)
    ).all()
    return {
        "results": [{"id": row.id, "name": row.name, "detail": row.detail} for row in found],
        "total": found[0].total if found else 0,
    }


@router.get("")
def search(db: Db, q: str = "") -> dict[str, Any]:
    text = q.strip().lower()
    # No name could hold these, and Postgres refuses to look for a null character.
    if not text or len(text) > LONGEST_NAME or "\0" in text:
        return {kind: {"results": [], "total": 0} for kind in KINDS}
    with db.read() as connection:
        return {kind: _find(connection, query, text) for kind, query in KINDS.items()}
