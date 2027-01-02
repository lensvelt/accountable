"""Checks who a request is from. The only source is the token Supabase Auth gave the browser."""

import json
import re
import time
from collections.abc import Callable
from dataclasses import dataclass
from functools import lru_cache
from threading import Lock
from typing import Annotated, Any
from urllib.request import urlopen

import jwt
from fastapi import Depends, Request
from fastapi.responses import JSONResponse
from starlette.concurrency import run_in_threadpool

# Signed with a private key that only Supabase holds. A shared secret is never accepted.
ALGORITHMS = ["ES256", "RS256"]
SIGNED_IN = "authenticated"
CLOCK_DIFFERENCE_SECONDS = 30

KEYS_LAST_SECONDS = 600
# Made-up tokens can name keys that don't exist. This limits how often they make us ask.
SECONDS_BETWEEN_FETCHES = 10
FETCH_LIMIT_SECONDS = 5


@lru_cache(maxsize=1000)
def _words(email: str) -> tuple[str, ...]:
    before_at = email.split("@")[0].split("+")[0]
    return tuple(word[0].upper() + word[1:] for word in re.split(r"[._-]+", before_at) if word)


def name_of(email: str) -> str:
    """The name to show for an email: dana.reyes@example.com is Dana Reyes."""
    return " ".join(_words(email)) or email


def initials_of(email: str) -> str:
    first, *others = _words(email) or (email,)
    return (first[0] + (others[-1][0] if others else "")).upper()


@dataclass(frozen=True)
class Person:
    """Someone who is signed in. The email is always in lower case."""

    email: str


class Refused(Exception):
    """The token isn't a good one."""


class KeysUnavailable(Exception):
    """Supabase's public keys can't be fetched, so nobody can be checked just now."""


def fetch_keys(address: str) -> dict[str, Any]:
    with urlopen(address, timeout=FETCH_LIMIT_SECONDS) as reply:
        return json.load(reply)


class PublicKeys:
    """The project's public keys, kept so that most requests don't wait for Supabase."""

    def __init__(self, address: str, clock: Callable[[], float] = time.monotonic):
        self._address = address
        self._clock = clock
        self._keys: dict[str, jwt.PyJWK] = {}
        self._fetched_at: float | None = None
        self._tried_at: float | None = None
        self._last_try_failed = False
        self._fetching = Lock()

    def find(self, key_id: str | None) -> jwt.PyJWK:
        with self._fetching:
            if (key_id not in self._keys or self._are_old()) and self._may_fetch():
                self._fetch()
            if key_id in self._keys:
                return self._keys[key_id]
            raise KeysUnavailable if self._last_try_failed else Refused

    def _are_old(self) -> bool:
        return self._fetched_at is None or self._clock() - self._fetched_at > KEYS_LAST_SECONDS

    def _may_fetch(self) -> bool:
        return self._tried_at is None or self._clock() - self._tried_at > SECONDS_BETWEEN_FETCHES

    def _fetch(self) -> None:
        self._tried_at = self._clock()
        try:
            found = jwt.PyJWKSet.from_dict(fetch_keys(self._address)).keys
        except (OSError, ValueError, jwt.PyJWTError):
            # The keys already here stay good, so people can carry on working.
            self._last_try_failed = True
            return
        self._last_try_failed = False
        self._fetched_at = self._clock()
        self._keys = {key.key_id: key for key in found if key.key_id}


class SignInCheck:
    def __init__(self, supabase_url: str):
        self._issuer = f"{supabase_url}/auth/v1"
        self._keys = PublicKeys(f"{self._issuer}/.well-known/jwks.json")

    def person(self, authorization: str | None) -> Person:
        """Who the request is from, worked out from its token alone."""
        kind, _, token = (authorization or "").partition(" ")
        if kind.lower() != "bearer" or not token:
            raise Refused
        try:
            header = jwt.get_unverified_header(token)
            if header.get("alg") not in ALGORITHMS:
                raise Refused
            claims = jwt.decode(
                token,
                self._keys.find(header.get("kid")),
                algorithms=ALGORITHMS,
                audience=SIGNED_IN,
                issuer=self._issuer,
                leeway=CLOCK_DIFFERENCE_SECONDS,
                options={"require": ["exp", "iss", "aud", "sub"]},
            )
        except jwt.PyJWTError as problem:
            raise Refused from problem
        email = claims.get("email")
        if claims.get("role") != SIGNED_IN or claims.get("is_anonymous"):
            raise Refused
        if not isinstance(email, str) or "@" not in email:
            raise Refused
        return Person(email.strip().lower())


def _is_api(path: str) -> bool:
    return path == "/api" or path.startswith("/api/")


async def require_sign_in(request: Request, call_next):
    """In front of every API address, including those that don't exist."""
    if _is_api(request.scope["path"]):
        check: SignInCheck = request.app.state.sign_in
        try:
            person = await run_in_threadpool(check.person, request.headers.get("authorization"))
        except Refused:
            return JSONResponse(
                {"message": "Sign in to use Accountable."},
                status_code=401,
                headers={"WWW-Authenticate": "Bearer"},
            )
        except KeysUnavailable:
            return JSONResponse(
                {"message": "Your sign-in can't be checked just now. Please try again."},
                status_code=503,
            )
        request.state.person = person
    return await call_next(request)


def _get_person(request: Request) -> Person:
    return request.state.person


SignedIn = Annotated[Person, Depends(_get_person)]
