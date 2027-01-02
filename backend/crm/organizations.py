"""Organizations: the companies we do business with."""

from typing import Annotated, Any

from fastapi import APIRouter
from sqlalchemy import func, select

from backend.crm import records
from backend.crm.contacts import contact_list
from backend.crm.deals import deal_list
from backend.crm.tables import OPEN_STAGES, contacts, deals, organizations
from backend.db import Db, alphabetical
from backend.fields import Form, Website, optional_text, required_text
from backend.sign_in import SignedIn

router = APIRouter(prefix="/api/organizations")

Name = Annotated[str | None, required_text(200, "Enter the organization's name.")]


class OrganizationChanges(Form):
    name: Name = None
    website: Website = None
    industry: Annotated[str | None, optional_text(200)] = None
    notes: Annotated[str | None, optional_text(5000)] = None


class NewOrganization(OrganizationChanges):
    name: Name


def _organization_list():
    people = (
        select(contacts.c.organization_id, func.count().label("contact_count"))
        .group_by(contacts.c.organization_id)
        .subquery()
    )
    open_deals = (
        select(
            deals.c.organization_id,
            func.count().label("open_deal_count"),
            func.sum(deals.c.value).label("open_value"),
        )
        .where(deals.c.stage.in_(OPEN_STAGES))
        .group_by(deals.c.organization_id)
        .subquery()
    )
    return (
        select(
            organizations,
            func.coalesce(people.c.contact_count, 0).label("contact_count"),
            func.coalesce(open_deals.c.open_deal_count, 0).label("open_deal_count"),
            func.coalesce(open_deals.c.open_value, 0).label("open_value"),
        )
        .outerjoin(people, people.c.organization_id == organizations.c.id)
        .outerjoin(open_deals, open_deals.c.organization_id == organizations.c.id)
        .order_by(alphabetical(organizations.c.name), organizations.c.id)
    )


def _view(connection, organization_id: int):
    records.require(connection, organizations, organization_id)
    [organization] = records.rows(
        connection, _organization_list().where(organizations.c.id == organization_id)
    )
    return {
        **organization,
        "contacts": records.rows(
            connection, contact_list().where(contacts.c.organization_id == organization_id)
        ),
        "deals": deal_list(connection, deals.c.organization_id == organization_id),
    }


@router.get("")
def list_organizations(db: Db) -> list[dict[str, Any]]:
    with db.read() as connection:
        return records.rows(connection, _organization_list())


@router.post("", status_code=201)
def add_organization(body: NewOrganization, db: Db, person: SignedIn) -> dict[str, Any]:
    with db.write() as connection:
        return _view(connection, records.add(connection, organizations, body.model_dump(), person))


@router.get("/{organization_id}")
def view_organization(organization_id: int, db: Db) -> dict[str, Any]:
    with db.read() as connection:
        return _view(connection, organization_id)


@router.patch("/{organization_id}")
def edit_organization(
    organization_id: int, body: OrganizationChanges, db: Db, person: SignedIn
) -> dict[str, Any]:
    with db.write() as connection:
        records.require(connection, organizations, organization_id)
        records.change(connection, organizations, organization_id, body.sent(), person)
        return _view(connection, organization_id)


@router.get("/{organization_id}/delete-impact")
def organization_delete_impact(organization_id: int, db: Db) -> dict[str, Any]:
    with db.read() as connection:
        records.require(connection, organizations, organization_id)
        return {
            "contacts": records.count(
                connection, contacts, contacts.c.organization_id == organization_id
            ),
            "deals": records.count(connection, deals, deals.c.organization_id == organization_id),
        }


@router.delete("/{organization_id}", status_code=204)
def delete_organization(organization_id: int, db: Db):
    with db.write() as connection:
        records.remove(connection, organizations, organization_id)
