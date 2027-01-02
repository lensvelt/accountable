"""The four sales tables. The database itself enforces links, deletions and valid choices.

These describe the tables to the code. `migrations/` creates and changes them, so a change here
needs a new migration too.
"""

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    ForeignKey,
    Integer,
    String,
    Table,
    Text,
    false,
)

from backend.db import UtcDateTime, metadata

# Each stage's usual probability of close, in pipeline order.
STAGES = {
    "New": 10,
    "Qualified": 25,
    "Proposal": 50,
    "Negotiation": 75,
    "Won": 100,
    "Lost": 0,
}
CLOSED_STAGES = ("Won", "Lost")
OPEN_STAGES = tuple(stage for stage in STAGES if stage not in CLOSED_STAGES)
STATUSES = ("Lead", "Qualified", "Customer")
ACTIVITY_TYPES = ("Note", "Call", "Email")
STAGE_CHANGE = "stage_change"
MAX_VALUE = 999_999_999


def _id() -> Column:
    return Column("id", Integer, primary_key=True)


def _history() -> list[Column]:
    """When, and the email of the person who did it. There is no table of people to link to."""
    return [
        Column("created_at", UtcDateTime, nullable=False),
        Column("created_by", String, nullable=False),
        Column("updated_at", UtcDateTime, nullable=False),
        Column("updated_by", String, nullable=False),
    ]


def _link(name: str, target: str, on_delete: str) -> Column:
    return Column(name, ForeignKey(target, ondelete=on_delete), index=True)


def _one_of(column: str, options, name: str) -> CheckConstraint:
    return CheckConstraint(Column(column, String).in_(options), name=name)


# Each table uses `sqlite_autoincrement`, which never reuses an ID, so an old link can't open a
# different record.

organizations = Table(
    "organizations",
    metadata,
    _id(),
    Column("name", String(200), nullable=False),
    Column("website", String),
    Column("industry", String(200)),
    Column("notes", Text),
    *_history(),
    sqlite_autoincrement=True,
)

contacts = Table(
    "contacts",
    metadata,
    _id(),
    Column("name", String(200), nullable=False),
    Column("email", String),
    Column("phone", String(50)),
    Column("job_title", String(200)),
    _link("organization_id", "organizations.id", "SET NULL"),
    Column("status", String, nullable=False),
    *_history(),
    _one_of("status", STATUSES, "valid_status"),
    sqlite_autoincrement=True,
)

deals = Table(
    "deals",
    metadata,
    _id(),
    Column("name", String(200), nullable=False),
    _link("organization_id", "organizations.id", "SET NULL"),
    _link("main_contact_id", "contacts.id", "SET NULL"),
    Column("stage", String, nullable=False),
    Column("lost_from_stage", String),
    Column("value", Integer, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("close_date", Date),
    Column("position", Integer, nullable=False),
    *_history(),
    _one_of("stage", STAGES, "valid_stage"),
    _one_of("lost_from_stage", STAGES, "valid_lost_from_stage"),
    CheckConstraint(f"value BETWEEN 0 AND {MAX_VALUE}", name="valid_value"),
    CheckConstraint("probability BETWEEN 0 AND 100", name="valid_probability"),
    sqlite_autoincrement=True,
)

activities = Table(
    "activities",
    metadata,
    _id(),
    Column("type", String, nullable=False),
    _link("contact_id", "contacts.id", "CASCADE"),
    _link("deal_id", "deals.id", "CASCADE"),
    Column("description", Text),
    Column("from_stage", String),
    Column("to_stage", String),
    Column("happened_at", UtcDateTime, nullable=False, index=True),
    Column("follow_up_date", Date),
    Column("done", Boolean, nullable=False, server_default=false()),
    *_history(),
    _one_of("type", (*ACTIVITY_TYPES, STAGE_CHANGE), "valid_type"),
    _one_of("from_stage", STAGES, "valid_from_stage"),
    _one_of("to_stage", STAGES, "valid_to_stage"),
    CheckConstraint("(contact_id IS NULL) <> (deal_id IS NULL)", name="one_owner"),
    sqlite_autoincrement=True,
)
