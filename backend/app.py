"""Creates the server, and turns errors into replies the screens can show."""

import sys
from pathlib import Path
from urllib.parse import urlsplit

import uvicorn
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException
from starlette.middleware.trustedhost import TrustedHostMiddleware

from backend import seed
from backend.config import BUILT_SCREENS, Settings, SettingsMissing
from backend.crm import (
    activities,
    contacts,
    dashboard,
    deals,
    organizations,
    pipeline,
    search,
    timeline,
)
from backend.db import Database, DatabaseProblem, prepare
from backend.fields import FieldErrors, field_messages
from backend.screens import Screens
from backend.sign_in import SignedIn, SignInCheck, initials_of, name_of, require_sign_in

LOCAL_HOSTS = ["localhost", "127.0.0.1"]


def create_app(settings: Settings, screens: Path | None = None) -> FastAPI:
    """`screens` is the folder of built screens to hand out, if something else isn't doing it."""
    prepare(settings.database_url, seed.fill)

    # The built-in documentation pages load files from the internet, so they are off.
    app = FastAPI(title="Accountable", docs_url=None, redoc_url=None, openapi_url=None)
    app.state.db = Database(settings.database_url)
    app.state.sign_in = SignInCheck(settings.supabase_url)
    app.get("/api/me")(view_me)
    areas = (organizations, contacts, deals, pipeline, timeline, activities, dashboard, search)
    for area in areas:
        app.include_router(area.router)

    if screens:
        app.mount("/", Screens(screens))

    # The last one added is the first to see a request.
    app.middleware("http")(require_sign_in)
    app.middleware("http")(refuse_other_websites)
    own_hosts = [settings.render_host] if settings.render_host else []
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=[*LOCAL_HOSTS, *own_hosts])
    app.exception_handler(HTTPException)(http_error)
    app.exception_handler(RequestValidationError)(validation_error)
    app.exception_handler(FieldErrors)(field_errors)
    app.exception_handler(Exception)(unexpected_error)
    return app


def view_me(person: SignedIn) -> dict[str, str]:
    return {
        "email": person.email,
        "name": name_of(person.email),
        "initials": initials_of(person.email),
    }


async def refuse_other_websites(request: Request, call_next):
    """A browser names the website a request came from. Only Accountable's own screens may call."""
    origin = request.headers.get("origin")
    if origin is not None and urlsplit(origin).netloc != request.headers.get("host"):
        return JSONResponse({"message": "Other websites can't use Accountable."}, status_code=403)
    return await call_next(request)


async def http_error(request: Request, error: HTTPException) -> JSONResponse:
    return JSONResponse(
        {"message": error.detail}, status_code=error.status_code, headers=error.headers
    )


async def validation_error(request: Request, error: RequestValidationError) -> JSONResponse:
    """One message for each wrong field, so the form can show it beside that field."""
    # Each location starts with where the value came from, such as "body".
    return _needs_correcting(field_messages(error.errors(), skip=1))


async def field_errors(request: Request, error: FieldErrors) -> JSONResponse:
    return _needs_correcting(error.errors)


def _needs_correcting(errors: dict[str, str]) -> JSONResponse:
    return JSONResponse(
        {"message": "Some details need correcting.", "errors": errors}, status_code=422
    )


async def unexpected_error(request: Request, error: Exception) -> JSONResponse:
    return JSONResponse(
        {"message": "Something went wrong in Accountable. Please try again."}, status_code=500
    )


def main() -> None:
    try:
        settings = Settings.from_environment()
        app = create_app(settings, BUILT_SCREENS if "--with-screens" in sys.argv else None)
    except (SettingsMissing, DatabaseProblem, FileNotFoundError) as problem:
        sys.exit(str(problem))
    uvicorn.run(
        app,
        # On a computer, only that computer can connect.
        host="0.0.0.0" if settings.render_host else "127.0.0.1",
        port=settings.api_port,
        log_level="warning",
    )


if __name__ == "__main__":
    main()
