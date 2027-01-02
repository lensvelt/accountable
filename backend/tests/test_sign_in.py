"""Who is allowed in, what they are called, and who did what. (R66, R69-R72, R83)"""

import json
import time

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import ec, rsa
from jwt.algorithms import RSAAlgorithm
from sqlalchemy import select

from backend import sign_in
from backend.crm.tables import organizations
from backend.sign_in import KeysUnavailable, PublicKeys, Refused, initials_of, name_of
from backend.tests.conftest import (
    KEY_ID,
    NINA,
    SAM,
    Api,
    claims_for,
    make_token,
    open_client,
    public_keys,
    signed_in_as,
)


def status(client, token: str) -> int:
    return client.get("/api/me", headers={"Authorization": f"Bearer {token}"}).status_code


def every_address(app) -> list[tuple[str, str]]:
    found = [
        (method.upper(), path.replace("{", "").replace("}", ""))
        for path, methods in app.openapi()["paths"].items()
        for method in methods
    ]
    assert len(found) > 20
    return found


def test_every_address_refuses_without_a_sign_in(app, client):
    del client.headers["Authorization"]
    nowhere = [("GET", "/api"), ("GET", "/api/nothing-here"), ("POST", "/api/nothing-here")]
    for method, address in every_address(app) + nowhere:
        reply = client.request(method, address, json={})
        assert reply.status_code == 401, (method, address)
        assert reply.json() == {"message": "Sign in to use Accountable."}


def test_who_is_signed_in(app):
    reply = open_client(app, "Dana.Reyes@Example.com").get("/api/me")
    assert reply.json() == {
        "email": "dana.reyes@example.com",
        "name": "Dana Reyes",
        "initials": "DR",
    }


@pytest.mark.parametrize(
    "changes",
    [
        {"exp": int(time.time()) - 120},
        {"iss": "https://another-project.supabase.co/auth/v1"},
        {"aud": "anon"},
        {"role": "service_role"},
        {"is_anonymous": True},
        {"email": ""},
        {"email": None},
        {"email": ["nina.hart@example.com"]},
        {"exp": None},
        {"sub": None},
    ],
    ids=str,
)
def test_a_token_that_is_not_for_someone_signed_in_is_refused(client, changes):
    claims = {name: value for name, value in {**claims_for(NINA), **changes}.items() if value}
    assert status(client, make_token(claims_for(NINA))) == 200
    assert status(client, make_token(claims)) == 401


def test_a_token_signed_by_anyone_else_is_refused(client):
    claims = claims_for(NINA)
    someone_elses_key = ec.generate_private_key(ec.SECP256R1())
    assert status(client, make_token(claims, key=someone_elses_key)) == 401
    assert status(client, make_token(claims, key="", algorithm="none")) == 401
    shared_secret = "a secret that both sides would have to know"
    assert status(client, make_token(claims, key=shared_secret, algorithm="HS256")) == 401

    header, _, signature = make_token(claims).split(".")
    _, other_claims, _ = make_token(claims_for(SAM)).split(".")
    assert status(client, f"{header}.{other_claims}.{signature}") == 401


@pytest.mark.parametrize(
    "value", ["", "Bearer", "Bearer ", "Bearer nonsense", "Basic bmluYTpwdw=="]
)
def test_anything_but_a_token_is_refused(client, value):
    assert client.get("/api/me", headers={"Authorization": value}).status_code == 401


def test_keys_that_cannot_be_fetched_do_not_sign_anyone_out(app, client, monkeypatch):
    def fail(_address):
        raise OSError("No connection")

    monkeypatch.setattr(sign_in, "fetch_keys", fail)
    reply = client.get("/api/me")
    assert reply.status_code == 503
    assert "try again" in reply.json()["message"]


class Supabase:
    """Counts how often its keys are asked for."""

    def __init__(self, monkeypatch):
        self.asked = 0
        self.working = True
        self.published = public_keys()
        self.now = 1000.0
        monkeypatch.setattr(sign_in, "fetch_keys", self.fetch)
        self.keys = PublicKeys("address", clock=lambda: self.now)

    def fetch(self, _address):
        self.asked += 1
        if not self.working:
            raise OSError("No connection")
        return self.published


@pytest.fixture
def supabase(monkeypatch):
    return Supabase(monkeypatch)


def test_keys_are_kept_and_unknown_ones_do_not_cause_repeated_fetching(supabase):
    for _ in range(5):
        supabase.keys.find(KEY_ID)
    for name in ("made-up", "another", None):
        with pytest.raises(Refused):
            supabase.keys.find(name)
    assert supabase.asked == 1


def test_a_new_key_is_found_after_a_short_wait(supabase):
    supabase.keys.find(KEY_ID)
    supabase.published = public_keys(key_id="newer")
    supabase.now += sign_in.SECONDS_BETWEEN_FETCHES + 1
    assert supabase.keys.find("newer")
    with pytest.raises(Refused):
        supabase.keys.find(KEY_ID)  # It has been withdrawn.


def test_known_keys_still_work_while_supabase_is_away(supabase):
    supabase.keys.find(KEY_ID)
    supabase.working = False
    supabase.now += sign_in.KEYS_LAST_SECONDS + 1
    assert supabase.keys.find(KEY_ID)
    with pytest.raises(KeysUnavailable):
        supabase.keys.find("newer")
    assert supabase.asked == 2


@pytest.mark.parametrize(
    ("email", "name", "initials"),
    [
        ("dana.reyes@example.com", "Dana Reyes", "DR"),
        ("dana@example.com", "Dana", "D"),
        ("ana-maria_de.souza@example.com", "Ana Maria De Souza", "AS"),
        ("dana.reyes+crm.test@example.com", "Dana Reyes", "DR"),
        (".dana..reyes.@example.com", "Dana Reyes", "DR"),
        ("danaMcCoy@example.com", "DanaMcCoy", "D"),
        ("élodie.b@example.com", "Élodie B", "ÉB"),
        ("+tag@example.com", "+tag@example.com", "+"),
    ],
)
def test_names_and_initials_come_from_the_email(email, name, initials):
    assert (name_of(email), initials_of(email)) == (name, initials)


def people(record) -> tuple[str, str | None]:
    return record["created_by_name"], record["updated_by_name"]


def test_adding_and_editing_record_who_did_it(api, sams_api, the_clock):
    organization = api.organization()
    added = {
        "organizations": organization,
        "contacts": api.contact(),
        "deals": api.deal(organization_id=organization["id"]),
    }
    added["activities"] = api.post(
        "/activities", description="Called", deal_id=added["deals"]["id"]
    )
    assert all(people(record) == ("Nina Hart", None) for record in added.values())
    assert all("created_by" not in record for record in added.values())

    the_clock.forward(minutes=5)
    for kind, record in added.items():
        words = {"description": "Rang"} if kind == "activities" else {"name": "New name"}
        edited = sams_api.patch(f"/{kind}/{record['id']}", **words)
        assert people(edited) == ("Nina Hart", "Sam Okoye")
        assert edited["created_at"] == record["created_at"]
        assert edited["updated_at"] > edited["created_at"]


def test_moving_a_deal_and_marking_done_count_as_changes(api, sams_api, the_clock):
    deal = api.deal()
    follow_up = api.post(
        "/activities", description="Ring", deal_id=deal["id"], follow_up_date="2026-03-20"
    )
    the_clock.forward(minutes=5)
    sams_api.move(deal, "Proposal")
    assert people(api.get(f"/deals/{deal['id']}")) == ("Nina Hart", "Sam Okoye")
    sams_api.patch(f"/activities/{follow_up['id']}", done=True)
    move, done = api.timeline("deals", deal)
    assert people(move) == ("Sam Okoye", None)
    assert people(done) == ("Nina Hart", "Sam Okoye")


def test_reordering_and_blanked_links_do_not_count_as_changes(api, sams_api, the_clock):
    organization = api.organization()
    contact = api.contact(organization_id=organization["id"])
    first = api.deal(organization_id=organization["id"], main_contact_id=contact["id"])
    api.deal(organization_id=organization["id"])
    the_clock.forward(minutes=5)

    sams_api.move(first, "New", place=0)
    assert people(api.get(f"/deals/{first['id']}")) == ("Nina Hart", None)
    sams_api.delete(f"/organizations/{organization['id']}")
    sams_api.delete(f"/contacts/{contact['id']}")
    left = api.get(f"/deals/{first['id']}")
    assert left["organization_id"] is left["main_contact_id"] is None
    assert people(left) == ("Nina Hart", None)


@pytest.mark.parametrize("field", ["created_by", "updated_by", "created_by_name", "created_at"])
def test_a_request_cannot_name_someone(api, field):
    organization = api.organization()
    deal = api.deal(organization_id=organization["id"])
    refused = {field: "This can't be set here."}
    extra = {field: SAM}
    assert api.errors("POST", "/organizations", name="A", **extra) == refused
    assert api.errors("POST", "/contacts", name="A", **extra) == refused
    linked = {"name": "A", "value": 1, "organization_id": organization["id"]}
    assert api.errors("POST", "/deals", **linked, **extra) == refused
    assert api.errors("PATCH", f"/deals/{deal['id']}", **extra) == refused
    body = {"description": "A", "deal_id": deal["id"], **extra}
    assert api.errors("POST", "/activities", **body) == refused


def test_names_outlive_an_account_and_edits_to_other_fields_survive(app, api, the_clock):
    leaver = Api(open_client(app, "Lee.Ver@example.com"))
    added = leaver.organization(industry="Wholesale", notes="First")
    the_clock.forward(minutes=5)
    # Two people have the same record open, and each changes a different field.
    leaver.patch(f"/organizations/{added['id']}", industry="Retail")
    api.patch(f"/organizations/{added['id']}", notes="Second")
    now = api.get(f"/organizations/{added['id']}")
    assert (now["industry"], now["notes"]) == ("Retail", "Second")
    assert people(now) == ("Lee Ver", "Nina Hart")

    with app.state.db.read() as connection:
        stored = connection.scalar(select(organizations.c.created_by))
    assert stored == "lee.ver@example.com"


def test_a_token_made_with_rsa_also_works(client, monkeypatch):
    """Supabase lets a project choose this kind of key."""
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    public = json.loads(RSAAlgorithm.to_jwk(private_key.public_key()))
    keys = {"keys": [{**public, "kid": KEY_ID, "alg": "RS256"}]}
    monkeypatch.setattr(sign_in, "fetch_keys", lambda _address: keys)
    token = jwt.encode(claims_for(NINA), private_key, "RS256", headers={"kid": KEY_ID})
    assert status(client, token) == 200
    assert client.get("/api/me", headers=signed_in_as(NINA)).status_code == 401
