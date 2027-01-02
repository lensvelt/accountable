""" "Today" is the date in South Africa, wherever the app is. (R81)"""

import os
import subprocess
import sys
from datetime import UTC, date, datetime

import pytest

from backend import clock
from backend.config import ROOT


@pytest.mark.parametrize(
    ("moment", "day"),
    [
        (datetime(2026, 3, 14, 21, 59, 59, tzinfo=UTC), date(2026, 3, 14)),
        (datetime(2026, 3, 14, 22, 0, 0, tzinfo=UTC), date(2026, 3, 15)),
        (datetime(2026, 12, 31, 22, 0, 0, tzinfo=UTC), date(2027, 1, 1)),
    ],
)
def test_the_day_changes_at_midnight_in_south_africa(the_clock, moment, day):
    the_clock.moment = moment
    assert clock.today() == day


# It prints the computer's own date too, which shows that the time zone was really changed.
PROGRAM = """
from datetime import UTC, datetime
from backend import clock
clock.now = lambda: datetime(2026, 3, 14, 22, 30, tzinfo=UTC)
print(clock.today(), clock.now().astimezone().date())
"""


@pytest.mark.parametrize(
    ("zone", "computers_date"), [("AAA11", "2026-03-14"), ("BBB-13", "2026-03-15")]
)
def test_the_computers_own_time_zone_makes_no_difference(zone, computers_date):
    said = subprocess.run(
        [sys.executable, "-c", PROGRAM],
        cwd=ROOT,
        env={**os.environ, "TZ": zone},
        capture_output=True,
        text=True,
        check=True,
    ).stdout
    assert said.split() == ["2026-03-15", computers_date]


def test_deals_become_late_when_the_day_changes_in_south_africa(api, the_clock):
    deal = api.deal(close_date="2026-03-15")
    the_clock.moment = datetime(2026, 3, 15, 21, 59, tzinfo=UTC)
    assert not api.get(f"/deals/{deal['id']}")["late"]
    the_clock.moment = datetime(2026, 3, 15, 22, 0, tzinfo=UTC)
    assert api.get(f"/deals/{deal['id']}")["late"]
    assert api.get("/dashboard")["today"] == "2026-03-16"
