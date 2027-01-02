"""Small steps that every kind of sales record shares."""

from typing import Any

from fastapi import HTTPException
from sqlalchemy import Connection, Table, func, select

from backend import clock
from backend.fields import MAX_ID
from backend.sign_in import Person, name_of


def require(connection: Connection, table: Table, record_id: int) -> dict[str, Any]:
    """The record, or a 404 reply if there isn't one."""
    row = None
    if 0 < record_id <= MAX_ID:
        row = connection.execute(select(table).where(table.c.id == record_id)).mappings().first()
    if row is None:
        raise HTTPException(404, f"This {table.name.removesuffix('s')} no longer exists.")
    return dict(row)


def exists(connection: Connection, table: Table, record_id: int) -> bool:
    return connection.execute(select(table.c.id).where(table.c.id == record_id)).first() is not None


def add(connection: Connection, table: Table, values: dict[str, Any], person: Person) -> int:
    now = clock.now()
    by = person.email
    new = table.insert().values(
        **values, created_at=now, created_by=by, updated_at=now, updated_by=by
    )
    return connection.execute(new.returning(table.c.id)).scalar_one()


def change(
    connection: Connection, table: Table, record_id: int, values: dict[str, Any], person: Person
) -> None:
    if values:
        connection.execute(
            table.update()
            .where(table.c.id == record_id)
            .values(**values, updated_at=clock.now(), updated_by=person.email)
        )


def remove(connection: Connection, table: Table, record_id: int) -> None:
    require(connection, table, record_id)
    connection.execute(table.delete().where(table.c.id == record_id))


def count(connection: Connection, table: Table, *conditions) -> int:
    query = select(func.count()).select_from(table).where(*conditions)
    return connection.execute(query).scalar_one()


def rows(connection: Connection, query) -> list[dict[str, Any]]:
    """What a query finds, ready to send: people appear by name, not by email."""
    return [_with_names(dict(row)) for row in connection.execute(query).mappings()]


def _with_names(row: dict[str, Any]) -> dict[str, Any]:
    if "created_by" in row:
        row["created_by_name"] = name_of(row.pop("created_by"))
        changed_by = row.pop("updated_by")
        # Blank until someone changes the record.
        was_changed = row["updated_at"] != row["created_at"]
        row["updated_by_name"] = name_of(changed_by) if was_changed else None
    return row
