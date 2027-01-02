"""The database connection. Each business area adds its own tables to `metadata`.

The shared app uses Postgres. The local copy and the tests each use a SQLite file.
"""

from collections.abc import Callable, Generator
from contextlib import contextmanager
from datetime import UTC, datetime
from pathlib import Path
from threading import Lock
from typing import Annotated

from alembic import command
from alembic.config import Config
from fastapi import Depends, Request
from sqlalchemy import (
    URL,
    ColumnElement,
    Connection,
    DateTime,
    Engine,
    MetaData,
    collate,
    create_engine,
    event,
    func,
    inspect,
    make_url,
    select,
)
from sqlalchemy.exc import ArgumentError, OperationalError
from sqlalchemy.types import TypeDecorator

metadata = MetaData()

MIGRATIONS = Path(__file__).resolve().parent / "migrations"

# Any number will do, as long as every copy of the app uses the same one.
TURN = 4_277_001

WRONG_ADDRESS = "DATABASE_URL should start with postgresql://, or sqlite:/// and a file."


class DatabaseProblem(Exception):
    """Why the app can't start, in plain words. Never includes the password."""


Fill = Callable[[Connection], None]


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


def alphabetical(column: ColumnElement[str]) -> ColumnElement[str]:
    """Sorts by name, ignoring case, in the same order on both kinds of database.

    Left to itself, Postgres ignores spaces and punctuation. "C" compares character by character.
    """
    return collate(func.lower(column), "C")


def read_address(url: str) -> URL:
    try:
        address = make_url(url)
    except ArgumentError:
        raise DatabaseProblem(WRONG_ADDRESS) from None
    if address.get_backend_name() in ("postgres", "postgresql"):
        return address.set(drivername="postgresql+psycopg")
    if address.get_backend_name() == "sqlite" and address.database:
        return address
    raise DatabaseProblem(WRONG_ADDRESS)


def make_engine(url: str) -> Engine:
    address = read_address(url)
    if address.get_backend_name() == "sqlite":
        return _make_sqlite_engine(address)
    # Supabase's free plan allows few connections, and closes quiet ones, so each is tested first.
    return create_engine(
        address,
        pool_size=3,
        max_overflow=2,
        pool_pre_ping=True,
        connect_args=postgres_options(address),
    )


def postgres_options(address: URL) -> dict[str, object]:
    # Supabase can share one connection between several visitors, which prepared statements upset.
    options: dict[str, object] = {"prepare_threshold": None}
    if "sslmode" not in address.query:
        options["sslmode"] = "require"
    return options


def _make_sqlite_engine(address: URL) -> Engine:
    # The timeout is how long to wait while `npm run seed` is replacing the data.
    engine = create_engine(address, connect_args={"timeout": 15})

    @event.listens_for(engine, "connect")
    def match_postgres(connection, _record):
        # SQLite ignores links between tables unless asked. Core has no other way to ask.
        connection.execute("PRAGMA foreign_keys=ON")
        # Its own lower case leaves accented letters as they are.
        connection.create_function("lower", 1, _lower, deterministic=True)
        connection.create_collation("C", lambda one, other: (one > other) - (one < other))

    return engine


def _lower(text: str | None) -> str | None:
    return None if text is None else text.lower()


class Database:
    def __init__(self, url: str):
        self.engine = make_engine(url)
        self._writing = Lock()

    def read(self):
        return self.engine.connect()

    @contextmanager
    def write(self) -> Generator[Connection]:
        """Saves everything done inside it, or nothing. One change runs at a time.

        It has saved by the time the block ends, so a reply sent after it is always true.
        """
        with self._writing, self.engine.begin() as connection:
            if connection.dialect.name == "postgresql":
                # The lock above works within one copy of the app. This one is shared by them all,
                # and is let go when the change is saved.
                connection.execute(select(func.pg_advisory_xact_lock(TURN)))
            yield connection


def prepare(url: str, fill: Fill) -> bool:
    """Creates and fills a new database, or brings the tables of an existing one up to date.

    Returns whether it was new, which means it had none of Accountable's tables.
    """
    address = read_address(url)
    if address.get_backend_name() == "sqlite":
        path = Path(str(address.database))
        if not path.exists():
            _build_file(path, fill)
            return True
    return _prepare_tables(url, fill)


def _build_file(path: Path, fill: Fill) -> None:
    """Built under another name, so an interrupted start can't leave half a database."""
    path.parent.mkdir(parents=True, exist_ok=True)
    unfinished = path.with_name(f"{path.name}.unfinished")
    unfinished.unlink(missing_ok=True)
    _prepare_tables(f"sqlite:///{unfinished.as_posix()}", fill)
    unfinished.replace(path)


def _prepare_tables(url: str, fill: Fill) -> bool:
    database = Database(url)
    try:
        with database.write() as connection:
            is_new = metadata.tables.keys().isdisjoint(inspect(connection).get_table_names())
            _migrate(connection)
            if is_new:
                fill(connection)
            return is_new
    except OperationalError as problem:
        raise DatabaseProblem(
            "The database can't be used. Check the internet connection and DATABASE_URL, then try "
            f"again. The reason given was:\n{problem.orig}"
        ) from problem
    finally:
        database.engine.dispose()


def migration_config() -> Config:
    config = Config()
    config.set_main_option("script_location", MIGRATIONS.as_posix().replace("%", "%%"))
    return config


def _migrate(connection: Connection) -> None:
    config = migration_config()
    config.attributes["connection"] = connection
    command.upgrade(config, "head")


def _get_db(request: Request) -> Database:
    return request.app.state.db


Db = Annotated[Database, Depends(_get_db)]
