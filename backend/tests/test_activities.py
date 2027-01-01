"""Activities, follow-ups and timelines. (R34-R39)"""

from datetime import datetime, timedelta

import pytest


def log(api, description="Called", **fields):
    return api.post("/activities", description=description, **fields)


def told(entries):
    return [entry["description"] for entry in entries]


def test_times_default_to_now_and_are_marked_as_utc(api, the_clock):
    contact = api.contact()
    entry = log(api, contact_id=contact["id"])
    happened = datetime.fromisoformat(entry["happened_at"])
    assert happened == the_clock.moment
    assert happened.utcoffset() == timedelta(0)
    given = log(api, contact_id=contact["id"], happened_at="2026-03-10T09:30:00-05:00")
    assert datetime.fromisoformat(given["happened_at"]).hour == 14


def test_newest_first_then_latest_added(api, the_clock):
    contact = api.contact()
    moment = (the_clock.moment - timedelta(days=2)).isoformat()
    log(api, "Older, added first", contact_id=contact["id"], happened_at=moment)
    log(api, "Newest", contact_id=contact["id"])
    log(api, "Older, added last", contact_id=contact["id"], happened_at=moment)
    assert told(api.timeline("contacts", contact)) == [
        "Newest",
        "Older, added last",
        "Older, added first",
    ]


def test_exactly_one_owner(api, client):
    contact, deal = api.contact(), api.deal()
    for owners in ({}, {"contact_id": contact["id"], "deal_id": deal["id"]}):
        reply = client.post("/api/activities", json={"description": "Called", **owners})
        assert reply.status_code == 422
    for owner in ({"contact_id": 999}, {"deal_id": 999}):
        reply = client.post("/api/activities", json={"description": "Called", **owner})
        assert reply.status_code == 404


def test_a_deals_entries_follow_its_main_contact(api):
    dana, tom = api.contact("Dana"), api.contact("Tom")
    deal = api.deal(main_contact_id=dana["id"])
    log(api, "On the deal", deal_id=deal["id"])
    log(api, "On Dana", contact_id=dana["id"])
    api.move(deal, "Qualified")

    hers = api.timeline("contacts", dana)
    assert set(told(hers)) == {"On the deal", "On Dana", "Moved from New to Qualified"}
    named = {entry["description"]: entry["deal_name"] for entry in hers}
    assert named["On the deal"] == named["Moved from New to Qualified"] == "Warehouse refit"
    assert named["On Dana"] is None
    assert set(told(api.timeline("deals", deal))) == {
        "On the deal",
        "Moved from New to Qualified",
    }

    api.patch(f"/deals/{deal['id']}", main_contact_id=tom["id"])
    assert told(api.timeline("contacts", dana)) == ["On Dana"]
    assert len(api.timeline("contacts", tom)) == 2


def test_no_future_times(api, the_clock):
    contact = api.contact()
    soon = (the_clock.moment + timedelta(minutes=1)).isoformat()
    body = {"contact_id": contact["id"], "description": "Called", "happened_at": soon}
    assert list(api.errors("POST", "/activities", **body)) == ["happened_at"]
    entry = log(api, contact_id=contact["id"])
    assert list(api.errors("PATCH", f"/activities/{entry['id']}", happened_at=soon)) == [
        "happened_at"
    ]


def test_edit_and_delete(api, client):
    contact = api.contact()
    entry = log(api, contact_id=contact["id"])
    edited = api.patch(f"/activities/{entry['id']}", type="Email", description="Wrote")
    assert (edited["type"], edited["description"]) == ("Email", "Wrote")
    assert edited["happened_at"] == entry["happened_at"]
    api.delete(f"/activities/{entry['id']}")
    assert api.timeline("contacts", contact) == []
    assert client.delete(f"/api/activities/{entry['id']}").status_code == 404


def test_done_needs_a_follow_up_date(api):
    contact = api.contact()
    body = {"contact_id": contact["id"], "description": "Called"}
    assert list(api.errors("POST", "/activities", **body, done=True)) == ["done"]
    address = f"/activities/{log(api, **body)['id']}"
    assert list(api.errors("PATCH", address, done=True)) == ["done"]

    assert api.patch(address, follow_up_date="2026-03-20", done=True)["done"] is True
    assert api.patch(address, done=False)["done"] is False
    api.patch(address, done=True)
    cleared = api.patch(address, follow_up_date=None)
    assert (cleared["follow_up_date"], cleared["done"]) == (None, False)


@pytest.mark.parametrize("method", ["PATCH", "DELETE"])
def test_stage_entries_cannot_be_changed(api, client, method):
    deal = api.deal()
    api.move(deal, "Won")
    [entry] = api.timeline("deals", deal)
    options = {"json": {"description": "Changed"}} if method == "PATCH" else {}
    reply = client.request(method, f"/api/activities/{entry['id']}", **options)
    assert reply.status_code == 422
    assert api.timeline("deals", deal) == [entry]
