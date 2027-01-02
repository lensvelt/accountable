"""The only place that decides what "now" and "today" are, so tests can choose the day."""

from datetime import UTC, date, datetime
from zoneinfo import ZoneInfo

# Everyone shares one "today", wherever they or the server are.
ZONE = ZoneInfo("Africa/Johannesburg")


def now() -> datetime:
    return datetime.now(UTC)


def today() -> date:
    """The date in South Africa."""
    return now().astimezone(ZONE).date()


def month_start(day: date, months_back: int = 0) -> date:
    """The first day of the month that is `months_back` months before the one `day` is in."""
    months = day.year * 12 + day.month - 1 - months_back
    return date(months // 12, months % 12 + 1, 1)
