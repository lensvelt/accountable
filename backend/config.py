"""Settings. Each can be replaced by an environment variable, which keeps the tests separate."""

import os
from dataclasses import dataclass, field
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def _database_url() -> str:
    default = f"sqlite:///{(ROOT / 'data' / 'accountable.db').as_posix()}"
    return os.environ.get("ACCOUNTABLE_DATABASE_URL", default)


def _api_port() -> int:
    return int(os.environ.get("ACCOUNTABLE_API_PORT", "8000"))


@dataclass(frozen=True)
class Settings:
    database_url: str = field(default_factory=_database_url)
    api_port: int = field(default_factory=_api_port)
