"""The built screens, handed out by the server. (R2, R83)"""

import pytest

from backend.app import create_app
from backend.screens import Screens
from backend.tests.conftest import open_client


@pytest.fixture
def project(tmp_path):
    """A project folder with secrets beside the built screens."""
    built = tmp_path / "frontend" / "dist"
    (built / "assets").mkdir(parents=True)
    (built / "index.html").write_text("<title>Accountable</title>")
    (built / "favicon.svg").write_text("<svg/>")
    (built / "assets" / "index-a1b2.js").write_text("start()")
    (tmp_path / ".env").write_text("DATABASE_URL=secret")
    (tmp_path / "frontend" / "package.json").write_text("{}")
    return tmp_path


@pytest.fixture
def visitor(settings, project):
    """Someone who hasn't signed in."""
    app = create_app(settings, project / "frontend" / "dist")
    client = open_client(app)
    del client.headers["Authorization"]
    yield client
    app.state.db.engine.dispose()


@pytest.mark.parametrize(
    "address", ["/", "/deals", "/deals/1", "/organizations?q=a.b", "/nothing/here", "/apiary"]
)
def test_every_page_address_opens_the_app(visitor, address):
    reply = visitor.get(address)
    assert reply.status_code == 200
    assert "<title>Accountable</title>" in reply.text
    assert reply.headers["content-type"].startswith("text/html")
    assert reply.headers["cache-control"] == "no-cache"  # So an update is seen straight away.


def test_the_screens_own_files_are_handed_out(visitor):
    script = visitor.get("/assets/index-a1b2.js")
    assert script.text == "start()"
    assert "immutable" in script.headers["cache-control"]
    assert visitor.get("/favicon.svg").status_code == 200


@pytest.mark.parametrize(
    "address",
    [
        "/assets/gone.js",
        "/assets",
        "/gone.png",
        "/.env",
        "/../../.env",
        "/%2e%2e/%2e%2e/.env",
        "/..%2f..%2f.env",
        "/..%5c..%5c.env",
        "/assets/..%5c..%5c..%5c.env",
        "/%2e%2e/package.json",
        "/index.html%00",
        "/C:%5cWindows%5cwin.ini",
    ],
)
def test_nothing_else_can_be_fetched(visitor, address):
    reply = visitor.get(address)
    assert reply.status_code == 404
    assert reply.json() == {"message": "Not Found"}


def test_the_screens_do_not_open_up_the_api(visitor):
    assert visitor.get("/api/deals").status_code == 401
    assert visitor.get("/api/nothing-here").status_code == 401


def test_an_api_address_that_does_not_exist_is_not_a_page(settings, project):
    app = create_app(settings, project / "frontend" / "dist")
    assert open_client(app).get("/api/nothing-here").status_code == 404
    app.state.db.engine.dispose()


def test_screens_that_were_never_built_are_explained(tmp_path):
    with pytest.raises(FileNotFoundError, match="npm start"):
        Screens(tmp_path)
