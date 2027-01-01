"""What goes, what stays, and that each warning's numbers match. (R40)"""

import pytest


@pytest.fixture
def linked(api):
    organization = api.organization()
    dana = api.contact(organization_id=organization["id"])
    api.contact("Tom", organization_id=organization["id"])
    deal = api.deal(organization_id=organization["id"], main_contact_id=dana["id"])
    owner = {"deal_id": deal["id"]}
    api.post("/activities", description="Deal note", **owner)
    api.post("/activities", description="Deal task", follow_up_date="2026-03-20", **owner)
    api.move(deal, "Qualified")
    owner = {"contact_id": dana["id"]}
    api.post("/activities", description="Task", follow_up_date="2026-03-01", **owner)
    api.post("/activities", description="Done", follow_up_date="2026-03-01", done=True, **owner)
    api.post("/activities", description="Note", **owner)
    return organization, dana, deal


def test_organization(api, linked):
    organization, dana, deal = linked
    address = f"/organizations/{organization['id']}"
    assert api.get(f"{address}/delete-impact") == {"contacts": 2, "deals": 1}
    api.delete(address)
    assert [c["organization_id"] for c in api.get("/contacts")] == [None, None]
    assert api.get(f"/deals/{deal['id']}")["organization_id"] is None
    assert len(api.timeline("contacts", dana)) == 6


def test_contact(api, linked):
    _, dana, deal = linked
    address = f"/contacts/{dana['id']}"
    assert api.get(f"{address}/delete-impact") == {
        "deals": 1,
        "activities": 3,
        "open_follow_ups": 1,
    }
    api.delete(address)
    assert api.get(f"/deals/{deal['id']}")["main_contact_id"] is None
    assert len(api.timeline("deals", deal)) == 3
    assert len(api.get("/dashboard")["recent"]) == 3


def test_deal(api, linked):
    _, dana, deal = linked
    address = f"/deals/{deal['id']}"
    assert api.get(f"{address}/delete-impact") == {
        "activities": 2,
        "open_follow_ups": 1,
        "stage_changes": 1,
        "won": None,
    }
    api.delete(address)
    assert len(api.timeline("contacts", dana)) == 3


def test_a_won_deal_warns_about_the_dashboard(api):
    won = api.deal(value=48_000, stage="Won", close_date="2026-03-02")
    impact = api.get(f"/deals/{won['id']}/delete-impact")
    assert impact["won"] == {"value": 48_000, "close_date": "2026-03-02"}
    api.delete(f"/deals/{won['id']}")
    assert api.get("/dashboard")["months"][-1] == {"month": "2026-03-01", "revenue": 0, "deals": 0}


def test_an_old_won_deal_no_longer_shows_so_there_is_no_warning(api):
    old = api.deal(stage="Won", close_date="2025-03-31")
    assert api.get(f"/deals/{old['id']}/delete-impact")["won"] is None


def test_past_figures_survive_deleting_the_organization_and_contact(api):
    contact = api.contact()
    deal = api.deal(stage="Won", value=900, main_contact_id=contact["id"])
    before = api.get("/dashboard")
    api.delete(f"/organizations/{deal['organization_id']}")
    api.delete(f"/contacts/{contact['id']}")
    after = api.get("/dashboard")
    assert after["months"] == before["months"]
    assert after["funnel"] == before["funnel"]


def test_the_database_itself_refuses_bad_data(app, api):
    """So no later code can get round the rules by mistake."""
    from datetime import date

    from sqlalchemy.exc import IntegrityError

    from backend import clock
    from backend.crm.tables import activities, contacts, deals

    deal, contact = api.deal(), api.contact()
    now = clock.now()
    note = {"type": "Note", "happened_at": now, "created_at": now, "updated_at": now}
    for statement in [
        deals.update().values(stage="Maybe"),
        deals.update().values(probability=101),
        deals.update().values(value=-1),
        deals.update().values(organization_id=999),
        contacts.update().values(status="Friend"),
        activities.insert().values(**note),
        activities.insert().values(**note, contact_id=contact["id"], deal_id=deal["id"]),
        activities.insert().values(**{**note, "type": "Meeting"}, deal_id=deal["id"]),
    ]:
        with pytest.raises(IntegrityError), app.state.db.write() as connection:
            connection.execute(statement)
    with app.state.db.write() as connection:
        connection.execute(deals.update().values(close_date=date(2026, 1, 1)))
