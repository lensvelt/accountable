"""Small steps that every kind of sales record shares."""

from typing import Any

from fastapi import HTTPException
from sqlalchemy import Connection, Table, func, select

from backend import clock
from backend.fields import MAX_ID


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


def add(connection: Connection, table: Table, values: dict[str, Any]) -> int:
    now = clock.now()
    new = table.insert().values(**values, created_at=now, updated_at=now)
    return connection.execute(new.returning(table.c.id)).scalar_one()


def change(connection: Connection, table: Table, record_id: int, values: dict[str, Any]) -> None:
    if values:
        connection.execute(
            table.update().where(table.c.id == record_id).values(**values, updated_at=clock.now())
        )


def remove(connection: Connection, table: Table, record_id: int) -> None:
    require(connection, table, record_id)
    connection.execute(table.delete().where(table.c.id == record_id))


def count(connection: Connection, table: Table, *conditions) -> int:
    query = select(func.count()).select_from(table).where(*conditions)
    return connection.execute(query).scalar_one()


def rows(connection: Connection, query) -> list[dict[str, Any]]:
    return [dict(row) for row in connection.execute(query).mappings()]
