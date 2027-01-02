"""Activities: notes, calls and emails, and their follow-ups."""

from typing import Annotated, Any

from fastapi import APIRouter, HTTPException
from sqlalchemy import Connection

from backend import clock
from backend.crm import records
from backend.crm.tables import ACTIVITY_TYPES, STAGE_CHANGE, activities, contacts, deals
from backend.crm.timeline import timeline
from backend.db import Db
from backend.fields import (
    FieldErrors,
    Form,
    Moment,
    OptionalDate,
    choice,
    record_id,
    required_text,
)
from backend.sign_in import SignedIn

router = APIRouter(prefix="/api/activities")

Description = Annotated[str | None, required_text(5000, "Describe what happened.")]


class ActivityChanges(Form):
    type: Annotated[str, choice(ACTIVITY_TYPES, "Choose Note, Call or Email.")] = "Note"
    description: Description = None
    happened_at: Moment = None
    follow_up_date: OptionalDate = None
    done: bool = False


class NewActivity(ActivityChanges):
    description: Description
    contact_id: Annotated[int | None, record_id("Choose a contact from the list.")] = None
    deal_id: Annotated[int | None, record_id("Choose a deal from the list.")] = None


def activity_impact(connection: Connection, owner) -> dict[str, int]:
    """How many activities, and open follow-ups among them, go when their owner is deleted."""
    logged = (owner, activities.c.type != STAGE_CHANGE)
    return {
        "activities": records.count(connection, activities, *logged),
        "open_follow_ups": records.count(connection, activities, *logged, *is_open_follow_up()),
    }


def is_open_follow_up():
    return activities.c.follow_up_date.is_not(None), activities.c.done.is_(False)


def _check_time(values) -> None:
    if "happened_at" in values and values["happened_at"] > clock.now():
        raise FieldErrors(happened_at="Choose a time that isn't in the future.")


def _view(connection, activity_id: int):
    [activity] = timeline(connection, activities.c.id == activity_id)
    return activity


def _require_editable(connection, activity_id: int):
    activity = records.require(connection, activities, activity_id)
    if activity["type"] == STAGE_CHANGE:
        raise HTTPException(
            422, "Stage changes are part of the deal's history and can't be changed."
        )
    return activity


@router.post("", status_code=201)
def add_activity(body: NewActivity, db: Db, person: SignedIn) -> dict[str, Any]:
    values = {"type": body.type, "happened_at": clock.now(), **body.sent()}
    _check_time(values)
    if values.get("done") and not values.get("follow_up_date"):
        raise FieldErrors(done="Add a follow-up date first.")
    if (body.contact_id is None) == (body.deal_id is None):
        raise HTTPException(422, "Log the activity on either a contact or a deal.")
    with db.write() as connection:
        if body.contact_id is not None:
            records.require(connection, contacts, body.contact_id)
        elif body.deal_id is not None:
            records.require(connection, deals, body.deal_id)
        return _view(connection, records.add(connection, activities, values, person))


@router.patch("/{activity_id}")
def edit_activity(
    activity_id: int, body: ActivityChanges, db: Db, person: SignedIn
) -> dict[str, Any]:
    values = body.sent()
    _check_time(values)
    with db.write() as connection:
        current = _require_editable(connection, activity_id)
        if values.get("follow_up_date", current["follow_up_date"]) is None:
            if values.get("done") and "follow_up_date" not in values:
                raise FieldErrors(done="Add a follow-up date first.")
            values["done"] = False
        records.change(connection, activities, activity_id, values, person)
        return _view(connection, activity_id)


@router.delete("/{activity_id}", status_code=204)
def delete_activity(activity_id: int, db: Db):
    with db.write() as connection:
        _require_editable(connection, activity_id)
        records.remove(connection, activities, activity_id)
