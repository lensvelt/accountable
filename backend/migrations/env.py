"""Runs the migrations. `db.py` starts it, and passes in the connection to use."""

from alembic import context

if context.is_offline_mode():
    # Only writes out the SQL for Postgres, without connecting to anything.
    context.configure(dialect_name="postgresql", literal_binds=True)
else:
    context.configure(connection=context.config.attributes["connection"])

with context.begin_transaction():
    context.run_migrations()
