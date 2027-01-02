"""How the server replies to errors, and who it refuses to talk to."""

from dataclasses import replace

import pytest
import uvicorn
from pydantic import BaseModel

from backend.app import create_app, main
from backend.config import Settings, SettingsMissing
from backend.tests.conftest import open_client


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


@pytest.fixture
def environment(monkeypatch):
    for name in ("RENDER", "RENDER_EXTERNAL_HOSTNAME", "PORT", "ACCOUNTABLE_API_PORT"):
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setenv("DATABASE_URL", "sqlite:///elsewhere.db")
    monkeypatch.setenv("SUPABASE_URL", "https://project.supabase.co/")
    return monkeypatch


def test_settings_come_from_the_environment(environment):
    usual = Settings("sqlite:///elsewhere.db", "https://project.supabase.co", api_port=8000)
    assert Settings.from_environment() == usual
    environment.setenv("ACCOUNTABLE_API_PORT", "8001")
    assert Settings.from_environment().api_port == 8001


@pytest.mark.parametrize("name", ["DATABASE_URL", "SUPABASE_URL"])
@pytest.mark.parametrize("value", [None, "", " "])
def test_a_missing_setting_is_named(environment, name, value):
    if value is None:
        environment.delenv(name)
    else:
        environment.setenv(name, value)
    with pytest.raises(SettingsMissing, match=rf"without {name}\. .*\.env.*Render"):
        Settings.from_environment()


def test_the_app_stops_with_a_plain_message_when_a_setting_is_missing(environment):
    environment.delenv("DATABASE_URL")
    with pytest.raises(SystemExit, match="DATABASE_URL"):
        main()


def test_renders_address_counts_only_on_render(environment):
    environment.setenv("RENDER_EXTERNAL_HOSTNAME", "accountable.onrender.com")
    environment.setenv("PORT", "12345")
    assert Settings.from_environment().render_host is None
    assert Settings.from_environment().api_port == 8000
    environment.setenv("RENDER", "true")
    assert Settings.from_environment().render_host == "accountable.onrender.com"
    assert Settings.from_environment().api_port == 12345
    environment.delenv("PORT")
    assert Settings.from_environment().api_port == 10000


def test_renders_address_is_accepted_there_and_refused_elsewhere(settings, client):
    there = {"host": "accountable.onrender.com", "origin": "https://accountable.onrender.com"}
    assert client.get("/api/me", headers=there).status_code == 400

    app = create_app(replace(settings, render_host="accountable.onrender.com"))
    hosted = open_client(app)
    assert hosted.get("/api/me", headers=there).status_code == 200
    assert hosted.get("/api/me", headers={"host": "example.com"}).status_code == 400
    other_site = {**there, "origin": "https://example.com"}
    assert hosted.get("/api/me", headers=other_site).status_code == 403
    app.state.db.engine.dispose()


@pytest.mark.parametrize(("on_render", "host"), [(True, "0.0.0.0"), (False, "127.0.0.1")])
def test_a_computer_accepts_connections_only_from_itself(
    environment, settings, monkeypatch, on_render, host
):
    environment.setenv("DATABASE_URL", settings.database_url)
    if on_render:
        environment.setenv("RENDER", "true")
        environment.setenv("RENDER_EXTERNAL_HOSTNAME", "accountable.onrender.com")
    started = []
    monkeypatch.setattr(uvicorn, "run", lambda app, **options: started.append((app, options)))
    main()
    [(app, options)] = started
    app.state.db.engine.dispose()
    assert options["host"] == host
