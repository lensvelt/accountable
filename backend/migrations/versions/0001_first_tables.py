"""The four sales tables.

Once the team's database has run this, it never changes. A later change to the tables is a new
file beside it, with the next number. Each new table needs row level security too.
"""

import sqlalchemy as sa
from alembic import op

revision = "0001"
down_revision = None

STAGES = "('New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost')"
TABLES = ("organizations", "contacts", "deals", "activities")


def _history() -> list[sa.Column]:
    return [
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("created_by", sa.String(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_by", sa.String(), nullable=False),
    ]


def _link(name: str, target: str, on_delete: str) -> sa.Column:
    return sa.Column(name, sa.Integer(), sa.ForeignKey(target, ondelete=on_delete))


def upgrade() -> None:
    op.create_table(
        "organizations",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("website", sa.String()),
        sa.Column("industry", sa.String(200)),
        sa.Column("notes", sa.Text()),
        *_history(),
        sqlite_autoincrement=True,
    )
    op.create_table(
        "contacts",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("email", sa.String()),
        sa.Column("phone", sa.String(50)),
        sa.Column("job_title", sa.String(200)),
        _link("organization_id", "organizations.id", "SET NULL"),
        sa.Column("status", sa.String(), nullable=False),
        *_history(),
        sa.CheckConstraint("status IN ('Lead', 'Qualified', 'Customer')", name="valid_status"),
        sqlite_autoincrement=True,
    )
    op.create_index("ix_contacts_organization_id", "contacts", ["organization_id"])
    op.create_table(
        "deals",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(200), nullable=False),
        _link("organization_id", "organizations.id", "SET NULL"),
        _link("main_contact_id", "contacts.id", "SET NULL"),
        sa.Column("stage", sa.String(), nullable=False),
        sa.Column("lost_from_stage", sa.String()),
        sa.Column("value", sa.Integer(), nullable=False),
        sa.Column("probability", sa.Integer(), nullable=False),
        sa.Column("close_date", sa.Date()),
        sa.Column("position", sa.Integer(), nullable=False),
        *_history(),
        sa.CheckConstraint(f"stage IN {STAGES}", name="valid_stage"),
        sa.CheckConstraint(f"lost_from_stage IN {STAGES}", name="valid_lost_from_stage"),
        sa.CheckConstraint("value BETWEEN 0 AND 999999999", name="valid_value"),
        sa.CheckConstraint("probability BETWEEN 0 AND 100", name="valid_probability"),
        sqlite_autoincrement=True,
    )
    op.create_index("ix_deals_organization_id", "deals", ["organization_id"])
    op.create_index("ix_deals_main_contact_id", "deals", ["main_contact_id"])
    op.create_table(
        "activities",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("type", sa.String(), nullable=False),
        _link("contact_id", "contacts.id", "CASCADE"),
        _link("deal_id", "deals.id", "CASCADE"),
        sa.Column("description", sa.Text()),
        sa.Column("from_stage", sa.String()),
        sa.Column("to_stage", sa.String()),
        sa.Column("happened_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("follow_up_date", sa.Date()),
        sa.Column("done", sa.Boolean(), nullable=False, server_default=sa.false()),
        *_history(),
        sa.CheckConstraint("type IN ('Note', 'Call', 'Email', 'stage_change')", name="valid_type"),
        sa.CheckConstraint(f"from_stage IN {STAGES}", name="valid_from_stage"),
        sa.CheckConstraint(f"to_stage IN {STAGES}", name="valid_to_stage"),
        sa.CheckConstraint("(contact_id IS NULL) <> (deal_id IS NULL)", name="one_owner"),
        sqlite_autoincrement=True,
    )
    op.create_index("ix_activities_contact_id", "activities", ["contact_id"])
    op.create_index("ix_activities_deal_id", "activities", ["deal_id"])
    op.create_index("ix_activities_happened_at", "activities", ["happened_at"])

    if op.get_context().dialect.name == "postgresql":
        # With no policies, Supabase's public Data API is refused. The server owns the tables, so
        # it isn't. Core has no other way to ask.
        for table in (*TABLES, "alembic_version"):
            op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")
