"""Contacts. (R3, R15)"""


def test_add_view_edit_and_delete(api, client):
    organization = api.organization()
    added = api.contact(
        email="dana@example.com", status="Customer", organization_id=organization["id"]
    )
    address = f"/contacts/{added['id']}"
    assert added["organization_name"] == "Northwind Supply"
    assert api.get(address) == added

    edited = api.patch(address, status="Qualified")
    assert (edited["status"], edited["email"]) == ("Qualified", "dana@example.com")
    assert api.patch(address, organization_id=None)["organization_name"] is None

    api.delete(address)
    assert client.get(f"/api{address}").status_code == 404
    assert client.get(f"/api{address}/timeline").status_code == 404


def test_list_is_by_name(api):
    for name in ("walter", "Dana", "Bea"):
        api.contact(name)
    assert [c["name"] for c in api.get("/contacts")] == ["Bea", "Dana", "walter"]


def test_view_shows_their_deals(api):
    dana, tom = api.contact("Dana"), api.contact("Tom")
    api.deal("Hers", main_contact_id=dana["id"])
    api.deal("His", main_contact_id=tom["id"])
    assert [d["name"] for d in api.get(f"/contacts/{dana['id']}")["deals"]] == ["Hers"]


def test_same_names_are_allowed(api):
    assert api.contact("Dana")["id"] != api.contact("Dana")["id"]


def test_missing_records_get_a_404(client):
    assert client.get("/api/contacts/999").json() == {"message": "This contact no longer exists."}
    assert client.patch("/api/contacts/999", json={"name": "A"}).status_code == 404
    assert client.delete("/api/contacts/999").status_code == 404
