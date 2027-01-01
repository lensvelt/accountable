"""How the server replies to errors, and who it refuses to talk to."""

import pytest
from pydantic import BaseModel

from backend.config import Settings


class Example(BaseModel):
    name: str
    value: int


@pytest.fixture(autouse=True)
def example_routes(app):
    @app.post("/api/example")
    def example(body: Example):
        return body

    @app.get("/api/broken")
    def broken():
        raise RuntimeError("private detail")


def test_missing_address_gets_a_404_message(client):
    reply = client.get("/api/nothing-here")
    assert reply.status_code == 404
    assert reply.json() == {"message": "Not Found"}


def test_invalid_data_gets_a_message_for_each_field(client):
    reply = client.post("/api/example", json={"value": "lots"})
    assert reply.status_code == 422
    assert set(reply.json()["errors"]) == {"name", "value"}


def test_an_unexpected_error_hides_the_details(client):
    reply = client.get("/api/broken")
    assert reply.status_code == 500
    assert "private detail" not in reply.text


@pytest.mark.parametrize("address", ["/docs", "/redoc", "/openapi.json"])
def test_documentation_pages_are_off(client, address):
    assert client.get(address).status_code == 404


def test_other_host_names_are_refused(client):
    reply = client.get("/api/nothing-here", headers={"host": "accountable.example.com"})
    assert reply.status_code == 400


@pytest.mark.parametrize("origin", ["https://example.com", "http://localhost:3000", "null"])
def test_other_websites_are_refused(client, origin):
    body = {"name": "Dana", "value": 1}
    reply = client.post("/api/example", json=body, headers={"origin": origin})
    assert reply.status_code == 403
    assert "access-control-allow-origin" not in reply.headers


def test_the_apps_own_screens_are_allowed(client):
    headers = {"host": "localhost:5173", "origin": "http://localhost:5173"}
    reply = client.post("/api/example", json={"name": "Dana", "value": 1}, headers=headers)
    assert reply.status_code == 200


def test_settings_can_be_replaced(monkeypatch):
    monkeypatch.setenv("ACCOUNTABLE_DATABASE_URL", "sqlite:///elsewhere.db")
    monkeypatch.setenv("ACCOUNTABLE_API_PORT", "8001")
    assert Settings() == Settings(database_url="sqlite:///elsewhere.db", api_port=8001)


def test_the_usual_database_is_in_the_data_folder(monkeypatch):
    monkeypatch.delenv("ACCOUNTABLE_DATABASE_URL", raising=False)
    assert Settings().database_url.endswith("/data/accountable.db")
