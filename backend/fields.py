"""Checks that any business area can use. Every message says how to fix the problem."""

import re
from collections.abc import Iterable, Mapping
from datetime import UTC, date, datetime
from typing import Annotated, Any
from urllib.parse import urlsplit

from pydantic import BaseModel, BeforeValidator, ConfigDict, ValidationError
from pydantic_core import PydanticCustomError

# The largest whole number Postgres can hold in an ID.
MAX_ID = 2**31 - 1

BROKEN_CHARACTER = "Remove the broken character, then try again."

# Plain words for problems found before a field's own check can run.
PLAIN_MESSAGES = {
    "missing": "This is needed.",
    "extra_forbidden": "This can't be set here.",
}


class FieldErrors(Exception):
    """Problems found after the basic checks, as a message for each field."""

    def __init__(self, errors: dict[str, str] | None = None, /, **more: str):
        self.errors = {**(errors or {}), **more}


def field_messages(problems: Iterable[Mapping[str, Any]], skip: int = 0) -> dict[str, str]:
    """One message for each wrong field. `skip` leaves out the start of each location."""
    errors: dict[str, str] = {}
    for problem in problems:
        field = ".".join(str(part) for part in problem["loc"][skip:])
        message = PLAIN_MESSAGES.get(problem["type"], problem["msg"])
        errors.setdefault(field, message.removeprefix("Value error, "))
    return errors


class Form(BaseModel):
    """The fields a form can send. Anything else is refused, so a typing mistake can't be missed."""

    model_config = ConfigDict(extra="forbid")

    def sent(self) -> dict[str, Any]:
        return self.model_dump(exclude_unset=True)

    @classmethod
    def problems(cls, data: dict[str, Any]) -> dict[str, str]:
        """A message for each wrong field, for forms with more checks to make before replying."""
        try:
            cls.model_validate(data)
        except ValidationError as error:
            return field_messages(error.errors())
        return {}


def _clean(value: Any) -> str | None:
    if value is None:
        return None
    if not isinstance(value, str):
        # Pydantic reports this beside the field. A TypeError would escape as a server error.
        raise PydanticCustomError("text_needed", "Enter text.")
    try:
        value.encode()
    except UnicodeEncodeError:
        # Half of a pair, such as part of an emoji. It can't be stored.
        raise ValueError(BROKEN_CHARACTER) from None
    if "\0" in value:
        # SQLite would store it, but Postgres can't.
        raise ValueError(BROKEN_CHARACTER)
    return value.strip() or None


def _check_length(text: str, limit: int) -> None:
    if len(text) > limit:
        raise ValueError(f"Use {limit:,} characters or fewer.")


# An edit can leave any field out, which reads as None. So a field that can't be blank has a type
# that allows None, and a check that refuses it when it is sent.


def required_text(limit: int, message: str) -> BeforeValidator:
    def check(value: Any) -> str:
        text = _clean(value)
        if text is None:
            raise ValueError(message)
        _check_length(text, limit)
        return text

    return BeforeValidator(check, json_schema_input_type=str)


def optional_text(limit: int) -> BeforeValidator:
    def check(value: Any) -> str | None:
        text = _clean(value)
        if text is not None:
            _check_length(text, limit)
        return text

    return BeforeValidator(check)


_HOST = re.compile(r"([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z0-9][a-z0-9-]*[a-z0-9]")


def _website(value: Any) -> str | None:
    text = _clean(value)
    if text is None:
        return None
    _check_length(text, 2000)
    # "mailto:x" names a kind of address, but the colon in "example.com:8080" starts a port.
    if "://" not in text and not re.match(r"[a-z][a-z0-9+.-]*:(?!\d)", text, re.IGNORECASE):
        text = f"https://{text}"
    try:
        parts = urlsplit(text)
        host = (parts.hostname or "").encode("idna").decode()
        _ = parts.port  # Reading it checks that it is a number.
    except ValueError:
        host = ""
    if re.search(r"\s", text) or not _HOST.fullmatch(host):
        raise ValueError("Enter a web address, such as www.example.com.")
    if parts.scheme not in ("http", "https"):
        raise ValueError("Use a web address that starts with http:// or https://.")
    return text


Website = Annotated[str | None, BeforeValidator(_website)]


def _email(value: Any) -> str | None:
    text = _clean(value)
    if text is None:
        return None
    _check_length(text, 254)
    if not re.fullmatch(r"[^\s@]+@[^\s@.]+(\.[^\s@.]+)+", text):
        raise ValueError("Enter an email address, such as name@example.com.")
    return text


Email = Annotated[str | None, BeforeValidator(_email)]


def whole_number(low: int, high: int, message: str) -> BeforeValidator:
    def check(value: Any) -> int:
        if isinstance(value, float) and value.is_integer():
            value = int(value)
        if isinstance(value, bool) or not isinstance(value, int) or not low <= value <= high:
            raise ValueError(message)
        return value

    return BeforeValidator(check, json_schema_input_type=int)


def choice(options: Iterable[str], message: str) -> BeforeValidator:
    allowed = tuple(options)

    def check(value: Any) -> str:
        if not isinstance(value, str) or value not in allowed:
            raise ValueError(message)
        return value

    return BeforeValidator(check)


def record_id(message: str) -> BeforeValidator:
    def check(value: Any) -> int | None:
        if value is None:
            return None
        if isinstance(value, bool) or not isinstance(value, int) or not 0 < value <= MAX_ID:
            raise ValueError(message)
        return value

    return BeforeValidator(check)


def _optional_date(value: Any) -> date | None:
    text = _clean(value)
    if text is None:
        return None
    if re.fullmatch(r"\d{4}-\d{2}-\d{2}", text):
        try:
            return date.fromisoformat(text)
        except ValueError:
            pass
    raise ValueError("Enter a valid date.")


OptionalDate = Annotated[date | None, BeforeValidator(_optional_date)]


def _moment(value: Any) -> datetime:
    text = _clean(value)
    try:
        moment = datetime.fromisoformat(text or "")
        if moment.tzinfo is not None:
            return moment.astimezone(UTC)
    except (ValueError, OverflowError):
        pass
    raise ValueError("Enter a valid date and time.")


Moment = Annotated[datetime | None, BeforeValidator(_moment, json_schema_input_type=datetime)]
