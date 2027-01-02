"""Half a second each, with 2,000 of every kind of record. (R54)"""

import time
from datetime import date, timedelta
from itertools import cycle

import pytest

from backend import clock
from backend.crm.tables import OPEN_STAGES, STAGES, activities, contacts, deals, organizations
from backend.tests.conftest import NINA

SIZE = 2000
LIMIT = 0.5


@pytest.fixture
def full(app, api):
    now = clock.now()
    times = {"created_at": now, "created_by": NINA, "updated_at": now, "updated_by": NINA}
    stages = list(STAGES)
    ids = range(1, SIZE + 1)
    with app.state.db.write() as connection:
        connection.execute(
            organizations.insert(), [{"name": f"Organization {n}", **times} for n in ids]
        )
        connection.execute(
            contacts.insert(),
            [
                {"name": f"Contact {n}", "organization_id": n, "status": "Lead", **times}
                for n in ids
            ],
        )
        connection.execute(
            deals.insert(),
            [
                {
                    "name": f"Deal {n}",
                    "organization_id": n,
                    "main_contact_id": n,
                    "stage": stages[n % 6],
                    "value": n,
                    "probability": STAGES[stages[n % 6]],
                    "close_date": date(2026, 3, 1)
                    + timedelta(days=n % 60 if stages[n % 6] in OPEN_STAGES else -(n % 300)),
                    "position": n,
                    **times,
                }
                for n in ids
            ],
        )
        connection.execute(
            activities.insert(),
            [
                {
                    "type": "Note",
                    "description": "Called",
                    "deal_id": n,
                    "happened_at": now,
                    "follow_up_date": date(2026, 3, 1),
                    **times,
                }
                for n in ids
            ],
        )
    return api


def timed(action) -> float:
    """The best of three, so another program being busy doesn't fail the test."""
    taken = []
    for _ in range(3):
        start = time.perf_counter()
        action()
        taken.append(time.perf_counter() - start)
    return min(taken)


def check_speed(actions) -> None:
    taken = {name: timed(action) for name, action in actions.items()}
    print({name: f"{seconds * 1000:.0f} ms" for name, seconds in taken.items()})
    assert {name: seconds for name, seconds in taken.items() if seconds > LIMIT} == {}


def test_lists_and_search(full):
    check_speed(
        {
            "organizations": lambda: full.get("/organizations"),
            "contacts": lambda: full.get("/contacts"),
            "deals": lambda: full.get("/deals"),
            # Every record matches, which is the most work.
            "search": lambda: full.get("/search?q=a"),
        }
    )


def test_pipeline_dashboard_and_timeline(full):
    deal = full.get("/deals/2")
    stages = cycle(["Qualified", "Proposal"])
    check_speed(
        {
            "pipeline": lambda: full.get("/pipeline"),
            "dashboard": lambda: full.get("/dashboard"),
            "move": lambda: full.move(deal, next(stages), 50),
            "timeline": lambda: full.get("/contacts/2/timeline"),
        }
    )
