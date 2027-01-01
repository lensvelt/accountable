"""Creates the server, and turns errors into replies the screens can show."""

from urllib.parse import urlsplit

import uvicorn
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException
from starlette.middleware.trustedhost import TrustedHostMiddleware

from backend import seed
from backend.config import Settings
from backend.crm import (
    activities,
    contacts,
    dashboard,
    deals,
    organizations,
    pipeline,
    timeline,
)
from backend.db import Database, create_if_new
from backend.fields import FieldErrors

# There is no sign-in, so the server answers only to this computer's own names.
LOCAL_HOSTS = ["localhost", "127.0.0.1"]


# Plain words for problems found before a field's own check can run.
PLAIN_MESSAGES = {
    "missing": "This is needed.",
    "extra_forbidden": "This can't be set here.",
}


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings()
    create_if_new(settings.database_url, seed.fill)

    # The built-in documentation pages load files from the internet, so they are off.
    app = FastAPI(title="Accountable", docs_url=None, redoc_url=None, openapi_url=None)
    app.state.db = Database(settings.database_url)
    for area in (organizations, contacts, deals, pipeline, timeline, activities, dashboard):
        app.include_router(area.router)

    app.middleware("http")(refuse_other_websites)
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=LOCAL_HOSTS)
    app.add_exception_handler(HTTPException, http_error)
    app.add_exception_handler(RequestValidationError, validation_error)
    app.add_exception_handler(FieldErrors, field_errors)
    app.add_exception_handler(Exception, unexpected_error)
    return app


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
    errors: dict[str, str] = {}
    for problem in error.errors():
        # The location starts with where the value came from, such as "body".
        field = ".".join(str(part) for part in problem["loc"][1:])
        message = PLAIN_MESSAGES.get(problem["type"], problem["msg"])
        errors.setdefault(field, message.removeprefix("Value error, "))
    return _needs_correcting(errors)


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


if __name__ == "__main__":
    uvicorn.run(
        create_app(),
        host="127.0.0.1",
        port=Settings().api_port,
        log_level="warning",
    )
