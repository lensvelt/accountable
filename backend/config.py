"""Settings, read from the environment only. `npm start` and `npm run dev` put them there."""

import os
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BUILT_SCREENS = ROOT / "frontend" / "dist"

RENDERS_USUAL_PORT = 10000


class SettingsMissing(Exception):
    def __init__(self, names: list[str]):
        super().__init__(
            f"Accountable can't start without {' and '.join(names)}. On a computer, put it in the "
            "file called .env. On Render, add it under Environment."
        )


@dataclass(frozen=True)
class Settings:
    database_url: str
    supabase_url: str
    api_port: int = 8000
    # The app's own address on Render, or None on a computer.
    render_host: str | None = None

    @classmethod
    def from_environment(cls) -> "Settings":
        needed = {name: os.environ.get(name, "") for name in ("DATABASE_URL", "SUPABASE_URL")}
        missing = [name for name, value in needed.items() if not value.strip()]
        if missing:
            raise SettingsMissing(missing)
        database_url, supabase_url = (value.strip() for value in needed.values())

        if os.environ.get("RENDER") == "true":
            port = os.environ.get("PORT", RENDERS_USUAL_PORT)
            render_host = os.environ.get("RENDER_EXTERNAL_HOSTNAME")
        else:
            port = os.environ.get("ACCOUNTABLE_API_PORT", cls.api_port)
            render_host = None
        return cls(database_url, supabase_url.rstrip("/"), int(port), render_host)
