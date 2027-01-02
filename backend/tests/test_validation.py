"""Every field's limits, just inside and just outside. (R12-R13)"""

import pytest

ORGANIZATION = {"name": "Northwind Supply"}
CONTACT = {"name": "Dana Reyes"}


@pytest.fixture
def owner(api):
    return api.contact()["id"]


@pytest.fixture
def deal_base(api):
    return {"name": "Refit", "value": 1, "organization_id": api.organization()["id"]}


@pytest.mark.parametrize(("field", "limit"), [("name", 200), ("industry", 200), ("notes", 5000)])
def test_organization_text_limits(api, field, limit):
    assert api.organization(**{**ORGANIZATION, field: "a" * limit})[field] == "a" * limit
    errors = api.errors("POST", "/organizations", **{**ORGANIZATION, field: "a" * (limit + 1)})
    assert errors == {field: f"Use {limit:,} characters or fewer."}


@pytest.mark.parametrize(("field", "limit"), [("name", 200), ("phone", 50), ("job_title", 200)])
def test_contact_text_limits(api, field, limit):
    assert api.contact(**{**CONTACT, field: "a" * limit})[field] == "a" * limit
    errors = api.errors("POST", "/contacts", **{**CONTACT, field: "a" * (limit + 1)})
    assert list(errors) == [field]


@pytest.mark.parametrize("blank", [None, "", "   \t"])
def test_names_are_required(api, deal_base, blank):
    assert list(api.errors("POST", "/organizations", name=blank)) == ["name"]
    assert list(api.errors("POST", "/contacts", name=blank)) == ["name"]
    assert list(api.errors("POST", "/deals", **{**deal_base, "name": blank})) == ["name"]


def test_every_wrong_field_gets_its_own_message(api):
    errors = api.errors("POST", "/deals", name=" ", value=None, organization_id=None)
    assert errors == {
        "name": "Enter the deal's name.",
        "value": "Enter whole dollars, from 0 to 999,999,999.",
        "organization_id": "Choose an organization.",
    }
    errors = api.errors("POST", "/contacts", name="", email="dana", status="Friend")
    assert set(errors) == {"name", "email", "status"}


def test_a_deals_own_rules_are_checked_along_with_the_basics(api, deal_base):
    body = {"name": "", "organization_id": None, "main_contact_id": 999, "close_date": "2099-01-01"}
    wrong = {"name", "organization_id", "main_contact_id", "close_date"}
    assert set(api.errors("POST", "/deals", **body, value=1, stage="Won")) == wrong

    won = api.post("/deals", **deal_base, stage="Won")
    assert set(api.errors("PATCH", f"/deals/{won['id']}", **body)) == wrong
    assert api.get(f"/deals/{won['id']}") == won


def test_an_unknown_stage_is_the_only_stage_problem_reported(api, deal_base):
    body = {**deal_base, "stage": "Maybe", "close_date": "2099-01-01"}
    assert list(api.errors("POST", "/deals", **body)) == ["stage"]


@pytest.mark.parametrize("character", ["\\ud800", "\\u0000"], ids=["half a pair", "null"])
def test_a_broken_character_is_explained_beside_its_field(api, client, deal_base, character):
    for address in ("/api/organizations", "/api/contacts", "/api/deals"):
        reply = client.post(
            address,
            content=f'{{"name": "A{character}B"}}',
            headers={"content-type": "application/json"},
        )
        assert reply.status_code == 422
        assert reply.json()["errors"]["name"] == "Remove the broken character, then try again."
    assert api.organization("Caf\u00e9 \U0001f600")["name"] == "Caf\u00e9 \U0001f600"


def test_a_deal_needs_an_organization(api):
    errors = api.errors("POST", "/deals", name="Refit", value=1, organization_id=None)
    assert errors == {"organization_id": "Choose an organization."}


def test_spaces_are_trimmed_and_blanks_stay_blank(api):
    saved = api.contact(name="  Dana Reyes ", job_title="   ", phone=" 555 0101 ", email="")
    assert saved["name"] == "Dana Reyes"
    assert saved["phone"] == "555 0101"
    assert saved["job_title"] is None
    assert saved["email"] is None


@pytest.mark.parametrize(
    ("typed", "saved"),
    [
        ("example.com", "https://example.com"),
        (" www.example.com/about ", "https://www.example.com/about"),
        ("http://example.com", "http://example.com"),
        ("HTTPS://Example.com", "HTTPS://Example.com"),
        ("example.com:8080", "https://example.com:8080"),
        ("", None),
    ],
)
def test_websites_accepted(api, typed, saved):
    assert api.organization(website=typed)["website"] == saved


@pytest.mark.parametrize(
    "typed",
    [
        "javascript:alert(1)",
        "javascript://example.com/%0aalert(1)",
        "ftp://example.com",
        "mailto:dana@example.com",
        "not a website",
        "example",
        "https://",
        "https://example.com:port",
        "https://example.com/a b",
    ],
)
def test_websites_refused(api, typed):
    assert list(api.errors("POST", "/organizations", name="A", website=typed)) == ["website"]


@pytest.mark.parametrize("typed", ["dana@example.com", "d.reyes+crm@mail.example.com"])
def test_emails_accepted(api, typed):
    assert api.contact(email=typed)["email"] == typed


@pytest.mark.parametrize(
    "typed", ["dana", "dana@", "@example.com", "dana@example", "da na@example.com", "a@b@c.com"]
)
def test_emails_refused(api, typed):
    assert list(api.errors("POST", "/contacts", name="Dana", email=typed)) == ["email"]


def test_contacts_start_as_leads(api):
    assert api.contact()["status"] == "Lead"


@pytest.mark.parametrize("value", [0, 999_999_999])
def test_values_accepted(api, deal_base, value):
    assert api.post("/deals", **{**deal_base, "value": value})["value"] == value


@pytest.mark.parametrize("value", [-1, 1_000_000_000, 10.5, "lots", "10", True, None])
def test_values_refused(api, deal_base, value):
    errors = api.errors("POST", "/deals", **{**deal_base, "value": value})
    assert errors == {"value": "Enter whole dollars, from 0 to 999,999,999."}


@pytest.mark.parametrize("probability", [0, 100])
def test_probabilities_accepted(api, deal_base, probability):
    assert api.post("/deals", **deal_base, probability=probability)["probability"] == probability


@pytest.mark.parametrize("probability", [-1, 101, 33.3, None])
def test_probabilities_refused(api, deal_base, probability):
    assert list(api.errors("POST", "/deals", **deal_base, probability=probability)) == [
        "probability"
    ]


@pytest.mark.parametrize("day", ["2026-02-30", "15/03/2026", "soon", 5])
def test_dates_refused(api, deal_base, day):
    assert list(api.errors("POST", "/deals", **deal_base, close_date=day)) == ["close_date"]


def test_leap_day_is_accepted(api, deal_base):
    assert api.post("/deals", **deal_base, close_date="2028-02-29")["close_date"] == "2028-02-29"


def test_links_must_exist(api, deal_base):
    errors = api.errors(
        "POST", "/deals", **{**deal_base, "organization_id": 999, "main_contact_id": 999}
    )
    assert set(errors) == {"organization_id", "main_contact_id"}
    assert list(api.errors("POST", "/contacts", name="Dana", organization_id=999)) == [
        "organization_id"
    ]


def test_activity_fields(api, owner):
    limit = api.post("/activities", contact_id=owner, description="a" * 5000)
    assert limit["type"] == "Note"
    refused = {
        "description": ["a" * 5001, " ", None],
        "type": ["Meeting", "stage_change", None],
        "happened_at": [None, "yesterday", "2026-03-15T09:00:00", "0001-01-01T00:00:00+14:00"],
        "follow_up_date": ["2026-13-01"],
    }
    for field, values in refused.items():
        for value in values:
            body = {"contact_id": owner, "description": "Called", field: value}
            assert list(api.errors("POST", "/activities", **body)) == [field]


def test_unknown_fields_are_refused(api):
    assert list(api.errors("POST", "/contacts", name="Dana", favorite=True)) == ["favorite"]


def test_the_same_checks_apply_to_edits(api):
    contact = api.contact()
    errors = api.errors("PATCH", f"/contacts/{contact['id']}", name=" ", email="dana")
    assert set(errors) == {"name", "email"}
