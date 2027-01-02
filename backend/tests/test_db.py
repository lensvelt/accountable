"""Creating the database, and what differs between SQLite and Postgres. (R3, R49, R75, R79)

Nothing here needs a Postgres server. The SQL for it is written out and read.
"""

import sqlite3
from io import StringIO

import pytest
from alembic import command
from sqlalchemy import select
from sqlalchemy.dialects import postgresql
from sqlalchemy.pool import QueuePool
from sqlalchemy.schema import CreateIndex, CreateTable

from backend import seed
from backend.crm.tables import activities, contacts, deals, organizations
from backend.db import (
    Database,
    DatabaseProblem,
    alphabetical,
    make_engine,
    metadata,
    migration_config,
    postgres_options,
    prepare,
)

POSTGRES = postgresql.dialect()
TABLES = (organizations, contacts, deals, activities)


def add_nothing(_connection) -> None:
    pass


def what_is_in(path) -> dict[str, str]:
    """Every table and index, as SQLite itself describes them."""
    connection = sqlite3.connect(path)
    found = connection.execute("SELECT name, sql FROM sqlite_master WHERE sql IS NOT NULL")
    described = {name: " ".join(sql.split()) for name, sql in found}
    connection.close()
    return described


@pytest.fixture(scope="module")
def postgres_sql() -> str:
    """The migrations, written out for Postgres."""
    config = migration_config()
    config.output_buffer = StringIO()
    command.upgrade(config, "head", sql=True)
    return config.output_buffer.getvalue()


def test_the_migrations_create_exactly_the_tables_in_the_code(settings, tmp_path):
    prepare(settings.database_url, add_nothing)
    migrated = what_is_in(tmp_path / "test.db")
    del migrated["alembic_version"], migrated["sqlite_sequence"]

    described = make_engine(f"sqlite:///{(tmp_path / 'described.db').as_posix()}")
    metadata.create_all(described)
    described.dispose()
    expected = what_is_in(tmp_path / "described.db")
    del expected["sqlite_sequence"]
    assert migrated == expected


def test_the_tables_are_the_same_on_postgres(postgres_sql):
    written = " ".join(postgres_sql.split())
    for table in TABLES:
        for part in (CreateTable(table), *(CreateIndex(index) for index in table.indexes)):
            assert " ".join(str(part.compile(dialect=POSTGRES)).split()) in written


def test_every_table_has_row_level_security_on_postgres(postgres_sql):
    created = {
        line.split()[2] for line in postgres_sql.splitlines() if line.startswith("CREATE TABLE")
    }
    assert created == {*metadata.tables, "alembic_version"}
    for table in created:
        assert f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY;" in postgres_sql
    assert "POLICY" not in postgres_sql


def test_starting_again_changes_nothing(settings, tmp_path):
    assert prepare(settings.database_url, seed.fill)
    before = (tmp_path / "test.db").read_bytes()
    assert not prepare(settings.database_url, seed.fill)
    assert (tmp_path / "test.db").read_bytes() == before


def test_a_database_with_none_of_our_tables_counts_as_new(settings, tmp_path):
    connection = sqlite3.connect(tmp_path / "test.db")
    connection.execute("CREATE TABLE something_else (id INTEGER)")
    connection.close()
    assert prepare(settings.database_url, seed.fill)
    assert "something_else" in what_is_in(tmp_path / "test.db")


def test_names_sort_the_same_way_whatever_the_case(settings):
    prepare(settings.database_url, add_nothing)
    database = Database(settings.database_url)
    values = {"created_by": "a@example.com", "updated_by": "a@example.com"}
    with database.write() as connection:
        for name in ("Élan", "zest", "A-one", "a two", "ÉCLAIR", "Ab"):
            moment = seed.clock.now()
            new = {"name": name, "created_at": moment, "updated_at": moment, **values}
            connection.execute(organizations.insert().values(**new))
        column = organizations.c.name
        found = connection.scalars(select(column).order_by(alphabetical(column))).all()
    database.engine.dispose()
    # Character by character: a space, then a hyphen, then letters, with accented letters last.
    assert found == ["a two", "A-one", "Ab", "zest", "ÉCLAIR", "Élan"]

    on_postgres = str(select(column).order_by(alphabetical(column)).compile(dialect=POSTGRES))
    assert on_postgres.endswith('ORDER BY lower(organizations.name) COLLATE "C"')


@pytest.mark.parametrize("start", ["postgresql", "postgres", "postgresql+psycopg"])
def test_postgres_connections_are_few_and_encrypted(start):
    engine = make_engine(f"{start}://team:secret@db.example.com:5432/postgres")
    assert engine.dialect.driver == "psycopg"
    assert isinstance(engine.pool, QueuePool)
    assert engine.pool.size() <= 5
    assert postgres_options(engine.url)["sslmode"] == "require"


def test_postgres_connections_are_tested_before_use(monkeypatch):
    given = {}
    monkeypatch.setattr("backend.db.create_engine", lambda _, **options: given.update(options))
    make_engine("postgresql://team:secret@db.example.com/postgres")
    assert given["pool_pre_ping"] is True


class FakeConnection:
    """Notes what is run on Postgres, without one."""

    dialect = POSTGRES

    def __init__(self):
        self.ran = []

    def execute(self, statement):
        self.ran.append(str(statement.compile(dialect=POSTGRES)))

    def __enter__(self):
        return self

    def __exit__(self, *_problem):
        pass


def test_on_postgres_a_change_waits_its_turn_before_doing_anything(monkeypatch):
    database = Database("postgresql://team@db.example.com/postgres")
    fake = FakeConnection()
    monkeypatch.setattr(database.engine, "begin", lambda: fake)
    with database.write() as connection:
        assert connection is fake
        assert len(fake.ran) == 1
        assert "pg_advisory_xact_lock" in fake.ran[0]


def test_a_database_that_cannot_be_used_is_explained(tmp_path):
    with pytest.raises(DatabaseProblem, match="Check the internet connection"):
        prepare(f"sqlite:///{tmp_path.as_posix()}", add_nothing)  # A folder, not a file.
