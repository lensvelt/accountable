"""The database connection. Each business area adds its own tables to `metadata`."""

from collections.abc import Callable, Iterator
from contextlib import contextmanager
from datetime import UTC, datetime
from pathlib import Path
from threading import Lock
from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy import (
    Connection,
    DateTime,
    Engine,
    MetaData,
    create_engine,
    event,
    inspect,
    make_url,
)
from sqlalchemy.types import TypeDecorator

metadata = MetaData()


class UtcDateTime(TypeDecorator):
    """A moment in time, stored in UTC and always read back marked as UTC."""

    impl = DateTime(timezone=True)
    cache_ok = True

    def process_bind_param(self, value: datetime | None, dialect) -> datetime | None:
        return None if value is None else value.astimezone(UTC)

    def process_result_value(self, value: datetime | None, dialect) -> datetime | None:
        if value is None:
            return None
        return value.replace(tzinfo=UTC) if value.tzinfo is None else value.astimezone(UTC)


def make_engine(url: str) -> Engine:
    if make_url(url).get_backend_name() != "sqlite":
        return create_engine(url)
    # The timeout is how long to wait while `npm run seed` is replacing the data.
    engine = create_engine(url, connect_args={"timeout": 15})

    @event.listens_for(engine, "connect")
    def enforce_links(connection, _record):
        # SQLite ignores links between tables unless asked. Core has no other way to ask.
        connection.execute("PRAGMA foreign_keys=ON")

    return engine


class Database:
    def __init__(self, url: str):
        self.engine = make_engine(url)
        self._writing = Lock()

    def read(self):
        return self.engine.connect()

    @contextmanager
    def write(self) -> Iterator[Connection]:
        """Saves everything done inside it, or nothing. One change runs at a time.

        It has saved by the time the block ends, so a reply sent after it is always true.
        """
        with self._writing, self.engine.begin() as connection:
            yield connection


def create_if_new(url: str, fill: Callable[[Connection], None]) -> bool:
    """Creates and fills the database if there isn't one. Returns whether it did.

    It is built under another name, so an interrupted start can't leave half a database.
    """
    if make_url(url).get_backend_name() != "sqlite":
        return _create_hosted_if_new(url, fill)
    path = Path(make_url(url).database)
    if path.exists():
        return False
    path.parent.mkdir(parents=True, exist_ok=True)
    unfinished = path.with_name(f"{path.name}.unfinished")
    unfinished.unlink(missing_ok=True)
    engine = make_engine(f"sqlite:///{unfinished.as_posix()}")
    try:
        with engine.begin() as connection:
            metadata.create_all(connection)
            fill(connection)
    finally:
        engine.dispose()
    unfinished.replace(path)
    return True


def _create_hosted_if_new(url: str, fill: Callable[[Connection], None]) -> bool:
    """For a database that isn't a file, which has to exist already but may have no tables."""
    engine = make_engine(url)
    try:
        with engine.begin() as connection:
            if inspect(connection).get_table_names():
                return False
            metadata.create_all(connection)
            fill(connection)
        return True
    finally:
        engine.dispose()


def _get_db(request: Request) -> Database:
    return request.app.state.db


Db = Annotated[Database, Depends(_get_db)]
