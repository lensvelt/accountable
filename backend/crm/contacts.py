"""Contacts: the people we deal with, including leads and customers."""

from typing import Annotated, Any

from fastapi import APIRouter
from sqlalchemy import select

from backend.crm import records
from backend.crm.activities import activity_impact
from backend.crm.deals import OrganizationId, deal_list
from backend.crm.tables import STATUSES, activities, contacts, deals, organizations
from backend.db import Db, alphabetical
from backend.fields import (
    Email,
    FieldErrors,
    Form,
    choice,
    optional_text,
    required_text,
)
from backend.sign_in import SignedIn

router = APIRouter(prefix="/api/contacts")

Name = Annotated[str | None, required_text(200, "Enter the contact's name.")]


class ContactChanges(Form):
    name: Name = None
    email: Email = None
    phone: Annotated[str | None, optional_text(50)] = None
    job_title: Annotated[str | None, optional_text(200)] = None
    organization_id: OrganizationId = None
    status: Annotated[str, choice(STATUSES, "Choose Lead, Qualified or Customer.")] = "Lead"


class NewContact(ContactChanges):
    name: Name


def contact_list():
    return (
        select(contacts, organizations.c.name.label("organization_name"))
        .outerjoin(organizations, organizations.c.id == contacts.c.organization_id)
        .order_by(alphabetical(contacts.c.name), contacts.c.id)
    )


def _view(connection, contact_id: int):
    records.require(connection, contacts, contact_id)
    [contact] = records.rows(connection, contact_list().where(contacts.c.id == contact_id))
    return {**contact, "deals": deal_list(connection, deals.c.main_contact_id == contact_id)}


def _check_organization(connection, values) -> None:
    organization_id = values.get("organization_id")
    if organization_id and not records.exists(connection, organizations, organization_id):
        raise FieldErrors(organization_id="That organization no longer exists. Choose another.")


@router.get("")
def list_contacts(db: Db) -> list[dict[str, Any]]:
    with db.read() as connection:
        return records.rows(connection, contact_list())


@router.post("", status_code=201)
def add_contact(body: NewContact, db: Db, person: SignedIn) -> dict[str, Any]:
    values = body.model_dump()
    with db.write() as connection:
        _check_organization(connection, values)
        return _view(connection, records.add(connection, contacts, values, person))


@router.get("/{contact_id}")
def view_contact(contact_id: int, db: Db) -> dict[str, Any]:
    with db.read() as connection:
        return _view(connection, contact_id)


@router.patch("/{contact_id}")
def edit_contact(contact_id: int, body: ContactChanges, db: Db, person: SignedIn) -> dict[str, Any]:
    values = body.sent()
    with db.write() as connection:
        records.require(connection, contacts, contact_id)
        _check_organization(connection, values)
        records.change(connection, contacts, contact_id, values, person)
        return _view(connection, contact_id)


@router.get("/{contact_id}/delete-impact")
def contact_delete_impact(contact_id: int, db: Db) -> dict[str, Any]:
    with db.read() as connection:
        records.require(connection, contacts, contact_id)
        return {
            "deals": records.count(connection, deals, deals.c.main_contact_id == contact_id),
            **activity_impact(connection, activities.c.contact_id == contact_id),
        }


@router.delete("/{contact_id}", status_code=204)
def delete_contact(contact_id: int, db: Db):
    with db.write() as connection:
        records.remove(connection, contacts, contact_id)
