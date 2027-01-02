import json
import time as real_time
from collections.abc import Generator
from datetime import date, datetime, time, timedelta
from pathlib import Path
from shutil import copyfile

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi import FastAPI
from fastapi.testclient import TestClient
from jwt.algorithms import ECAlgorithm
from sqlalchemy import Engine, event

from backend import clock, sign_in
from backend.app import create_app
from backend.config import Settings
from backend.db import prepare

TODAY = date(2026, 3, 15)

NINA = "nina.hart@example.com"
SAM = "sam.okoye@example.com"

# Nothing answers here, so a test that tried to reach Supabase would fail.
SUPABASE_URL = "http://127.0.0.1:1"
PRIVATE_KEY = ec.generate_private_key(ec.SECP256R1())
KEY_ID = "test-key"


def public_keys(private_key=PRIVATE_KEY, key_id=KEY_ID) -> dict:
    """What Supabase publishes, for a given private key."""
    key = json.loads(ECAlgorithm.to_jwk(private_key.public_key()))
    return {"keys": [{**key, "kid": key_id, "alg": "ES256", "use": "sig"}]}


def claims_for(email: str) -> dict:
    return {
        "iss": f"{SUPABASE_URL}/auth/v1",
        "aud": "authenticated",
        "role": "authenticated",
        "sub": "00000000-0000-0000-0000-000000000001",
        "email": email,
        "is_anonymous": False,
        "exp": int(real_time.time()) + 3600,
    }


def make_token(claims: dict, key=PRIVATE_KEY, algorithm="ES256", key_id=KEY_ID) -> str:
    return jwt.encode(claims, key, algorithm=algorithm, headers={"kid": key_id})


def signed_in_as(email: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {make_token(claims_for(email))}"}


@event.listens_for(Engine, "do_connect")
def only_sqlite(dialect, _record, _arguments, _options):
    if dialect.name != "sqlite":
        raise AssertionError("The tests may only use a SQLite file.")


@event.listens_for(Engine, "connect")
def skip_waiting_for_the_disk(connection, _record):
    """Test databases are thrown away, so they needn't survive a power cut. Much faster."""
    connection.execute("PRAGMA synchronous=OFF")


class Clock:
    """Stands in for the computer's clock."""

    def __init__(self, monkeypatch):
        self.set(TODAY)
        monkeypatch.setattr(clock, "now", lambda: self.moment)

    def set(self, day: date, at: time = time(12, 0)) -> None:
        self.moment = datetime.combine(day, at, clock.ZONE)

    def forward(self, **amount) -> None:
        self.moment += timedelta(**amount)


@pytest.fixture(autouse=True)
def the_clock(monkeypatch) -> Clock:
    return Clock(monkeypatch)


@pytest.fixture(autouse=True)
def supabase_keys(monkeypatch) -> None:
    monkeypatch.setattr(sign_in, "fetch_keys", lambda _address: public_keys())


@pytest.fixture
def settings(tmp_path) -> Settings:
    return Settings(
        database_url=f"sqlite:///{(tmp_path / 'test.db').as_posix()}", supabase_url=SUPABASE_URL
    )


@pytest.fixture(scope="session")
def empty_database(tmp_path_factory) -> Path:
    path = tmp_path_factory.mktemp("empty") / "empty.db"
    prepare(f"sqlite:///{path.as_posix()}", lambda connection: None)
    return path


@pytest.fixture
def app(settings, empty_database, tmp_path) -> Generator[FastAPI]:
    """The app with a new, empty database, copied because that is quicker than creating it."""
    copyfile(empty_database, tmp_path / "test.db")
    app = create_app(settings)
    yield app
    app.state.db.engine.dispose()


def open_client(app: FastAPI, email: str = NINA) -> TestClient:
    return TestClient(
        app,
        base_url="http://localhost",
        headers=signed_in_as(email),
        raise_server_exceptions=False,
    )


@pytest.fixture
def client(app) -> Generator[TestClient]:
    """Signed in as Nina."""
    # Opening it once keeps one event loop, instead of starting one for every request.
    with open_client(app) as client:
        yield client


class Api:
    """Short ways to do common things through the real addresses."""

    def __init__(self, client):
        self.client = client

    def ok(self, method, address, **options):
        reply = self.client.request(method, f"/api{address}", **options)
        assert reply.is_success, reply.text
        return reply.json() if reply.content else None

    def get(self, address):
        return self.ok("GET", address)

    def post(self, address, **body):
        return self.ok("POST", address, json=body)

    def patch(self, address, **body):
        return self.ok("PATCH", address, json=body)

    def delete(self, address):
        return self.ok("DELETE", address)

    def errors(self, method, address, **body):
        reply = self.client.request(method, f"/api{address}", json=body)
        assert reply.status_code == 422, reply.text
        return reply.json()["errors"]

    def organization(self, name="Northwind Supply", **fields):
        return self.post("/organizations", name=name, **fields)

    def contact(self, name="Dana Reyes", **fields):
        return self.post("/contacts", name=name, **fields)

    def deal(self, name="Warehouse refit", value=1000, **fields):
        if "organization_id" not in fields:
            fields["organization_id"] = self.organization()["id"]
        return self.post("/deals", name=name, value=value, **fields)

    def move(self, deal, stage, place=0):
        return self.post(f"/deals/{deal['id']}/move", stage=stage, place=place)

    def column(self, stage):
        columns = {column["stage"]: column for column in self.get("/pipeline")["columns"]}
        return columns[stage]

    def names(self, stage):
        return [card["name"] for card in self.column(stage)["deals"]]

    def timeline(self, kind, record):
        return self.get(f"/{kind}/{record['id']}/timeline")


@pytest.fixture
def api(client) -> Api:
    return Api(client)


@pytest.fixture
def sams_api(app, client) -> Api:
    """The same app, used by someone else."""
    return Api(open_client(app, SAM))
