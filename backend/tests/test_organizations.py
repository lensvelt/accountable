"""Organizations. (R3, R15)"""


def test_add_view_edit_and_delete(api, client):
    added = api.organization(
        "Northwind Supply", website="example.com", industry="Wholesale", notes="Busy in fall"
    )
    address = f"/organizations/{added['id']}"
    assert api.get(address) == added
    assert added["contacts"] == added["deals"] == []

    edited = api.patch(address, industry="Logistics")
    assert edited["industry"] == "Logistics"
    assert edited["notes"] == "Busy in fall"  # Only what was sent changes.
    assert api.patch(address, notes="")["notes"] is None

    api.delete(address)
    assert client.get(f"/api{address}").status_code == 404
    assert api.get("/organizations") == []


def test_list_is_by_name_with_counts_and_open_value(api):
    busy = api.organization("northwind")
    api.organization("Acme")
    api.contact(organization_id=busy["id"])
    api.contact(organization_id=busy["id"])
    api.deal(value=100, organization_id=busy["id"])
    api.deal(value=250, organization_id=busy["id"], stage="Negotiation")
    api.deal(value=9000, organization_id=busy["id"], stage="Won")
    api.deal(value=9000, organization_id=busy["id"], stage="Lost")

    first, second = api.get("/organizations")
    assert (first["name"], second["name"]) == ("Acme", "northwind")
    assert [first[k] for k in ("contact_count", "open_deal_count", "open_value")] == [0, 0, 0]
    assert [second[k] for k in ("contact_count", "open_deal_count", "open_value")] == [2, 2, 350]


def test_view_shows_linked_records(api):
    organization = api.organization()
    other = api.organization("Other")
    api.contact("Dana", organization_id=organization["id"])
    api.contact("Elsewhere", organization_id=other["id"])
    api.deal("Refit", organization_id=organization["id"])
    view = api.get(f"/organizations/{organization['id']}")
    assert [c["name"] for c in view["contacts"]] == ["Dana"]
    assert [d["name"] for d in view["deals"]] == ["Refit"]


def test_missing_records_get_a_404(client):
    for method, address in [
        ("GET", "/999"),
        ("GET", "/0"),
        ("GET", f"/{2**70}"),
        ("PATCH", "/999"),
        ("DELETE", "/999"),
        ("GET", "/999/delete-impact"),
    ]:
        options = {"json": {"name": "A"}} if method == "PATCH" else {}
        reply = client.request(method, f"/api/organizations{address}", **options)
        assert reply.status_code == 404, address
        assert reply.json() == {"message": "This organization no longer exists."}


def test_ids_are_never_reused(api):
    first = api.organization()
    api.delete(f"/organizations/{first['id']}")
    assert api.organization()["id"] > first["id"]
