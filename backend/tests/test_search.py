"""The search box in the top bar. (R75, R76)"""

import pytest

NOTHING = {"results": [], "total": 0}


@pytest.fixture
def find(client):
    def find(text, kind="organizations"):
        """The names found, in order."""
        reply = client.get("/api/search", params={"q": text})
        assert reply.status_code == 200, reply.text
        return [result["name"] for result in reply.json()[kind]["results"]]

    return find


def test_finds_every_kind_by_part_of_its_name(api):
    acme = api.organization("Halden Freight", website="halden.example.com")
    person = api.contact("Aldo Reyes", organization_id=acme["id"])
    deal = api.deal("Baldwin refit", organization_id=acme["id"])
    assert api.get("/search?q=ald") == {
        "organizations": {
            "results": [
                {"id": acme["id"], "name": "Halden Freight", "detail": "https://halden.example.com"}
            ],
            "total": 1,
        },
        "contacts": {
            "results": [{"id": person["id"], "name": "Aldo Reyes", "detail": "Halden Freight"}],
            "total": 1,
        },
        "deals": {
            "results": [{"id": deal["id"], "name": "Baldwin refit", "detail": "Halden Freight"}],
            "total": 1,
        },
    }


def test_a_contact_without_an_organization_has_no_second_line(api):
    api.contact("Dana Reyes")
    assert api.get("/search?q=dana")["contacts"]["results"][0]["detail"] is None


def test_case_is_ignored_even_in_accented_letters(api, find):
    api.organization("Élan Öst")
    for text in ("élan", "ÉLAN", "öST"):
        assert find(text) == ["Élan Öst"]


def test_special_characters_mean_themselves(api, find):
    for name in ("100% Cotton", "1000 Cottons", "Snake_case", "Snakes case", "A/B", "AB", "C\\D"):
        api.organization(name)
    assert find("100%") == ["100% Cotton"]
    assert find("%") == ["100% Cotton"]
    assert find("e_c") == ["Snake_case"]
    assert find("a/b") == ["A/B"]
    assert find("\\") == ["C\\D"]


def test_spaces_at_the_ends_are_ignored_but_not_inside(api, find):
    api.organization("Blue Harbor")
    assert find("  blue harbor ") == ["Blue Harbor"]
    assert find("blueharbor") == []


def test_names_that_start_with_it_come_first_then_alphabetical(api, find):
    for name in ("The Art House", "artisan Co", "Art Supply", "Bart Ltd"):
        api.organization(name)
    assert find("art") == ["Art Supply", "artisan Co", "Bart Ltd", "The Art House"]


def test_shows_five_and_counts_them_all(api):
    for number in range(7):
        api.organization(f"Branch {number}")
    found = api.get("/search?q=branch")["organizations"]
    assert [result["name"] for result in found["results"]] == [f"Branch {n}" for n in range(5)]
    assert found["total"] == 7


def test_only_names_are_searched(api):
    acme = api.organization("Acme", website="findme.com", industry="findme", notes="findme")
    api.contact("Dana", email="findme@example.com", job_title="findme", organization_id=acme["id"])
    assert set(map(str, api.get("/search?q=findme").values())) == {str(NOTHING)}


@pytest.mark.parametrize("text", ["", "   ", "a\0b", "a" * 201, "a" * 60_000])
def test_what_no_name_could_hold_finds_nothing(api, client, text):
    api.organization("aaa")
    reply = client.get("/api/search", params={"q": text})
    assert reply.json() == dict.fromkeys(("organizations", "contacts", "deals"), NOTHING)
