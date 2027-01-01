"""Deals as records. Their rules are in test_deal_rules.py. (R3, R15, R26)"""


def test_add_view_edit_and_delete(api, client):
    contact = api.contact()
    added = api.deal(value=48_000, main_contact_id=contact["id"])
    address = f"/deals/{added['id']}"
    assert added["organization_name"] == "Northwind Supply"
    assert added["main_contact_name"] == "Dana Reyes"
    assert (added["stage"], added["probability"], added["close_date"]) == ("New", 10, None)
    assert api.get(address) == added

    edited = api.patch(address, value=50_000)
    assert (edited["value"], edited["name"]) == (50_000, "Warehouse refit")
    assert api.patch(address, main_contact_id=None)["main_contact_name"] is None

    api.delete(address)
    assert client.get(f"/api{address}").status_code == 404
    assert client.get(f"/api{address}/timeline").status_code == 404
    assert client.post(f"/api{address}/move", json={"stage": "Won", "place": 0}).status_code == 404


def test_list_is_soonest_to_close_first_with_blanks_last(api):
    api.deal("Undated")
    api.deal("Later", close_date="2026-06-01")
    api.deal("Sooner", close_date="2026-04-01")
    assert [d["name"] for d in api.get("/deals")] == ["Sooner", "Later", "Undated"]


def test_an_organization_can_be_changed_but_not_removed(api):
    deal = api.deal()
    other = api.organization("Other")
    address = f"/deals/{deal['id']}"
    assert api.patch(address, organization_id=other["id"])["organization_name"] == "Other"
    assert api.errors("PATCH", address, organization_id=None) == {
        "organization_id": "Choose an organization."
    }


def test_a_deal_whose_organization_was_deleted_can_still_be_changed(api):
    deal = api.deal()
    api.delete(f"/organizations/{deal['organization_id']}")
    address = f"/deals/{deal['id']}"
    edited = api.patch(address, name="Renamed", organization_id=None)
    assert (edited["name"], edited["organization_name"]) == ("Renamed", None)
    api.move(deal, "Proposal")
    assert api.get(address)["stage"] == "Proposal"
