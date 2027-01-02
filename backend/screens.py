"""Hands out the built screens, and nothing else from the project."""

from pathlib import Path, PurePosixPath

from starlette.exceptions import HTTPException
from starlette.responses import Response
from starlette.staticfiles import StaticFiles
from starlette.types import Scope

OPENING_PAGE = "index.html"


def _is_page(path: str) -> bool:
    """Pages such as /deals/1 aren't files: the app itself works out what to show."""
    parts = PurePosixPath(path.replace("\\", "/")).parts
    return not parts or (parts[0] not in ("api", "assets") and "." not in parts[-1])


class Screens(StaticFiles):
    def __init__(self, folder: Path):
        if not (folder / OPENING_PAGE).is_file():
            raise FileNotFoundError("The screens haven't been built. Start the app with npm start.")
        super().__init__(directory=folder)

    async def get_response(self, path: str, scope: Scope) -> Response:
        page = _is_page(path)
        if "\0" in path:
            raise HTTPException(404)
        reply = await super().get_response(OPENING_PAGE if page else path, scope)
        # The opening page names the current version's files, so it is checked each time.
        # Those files have a new name whenever they change.
        is_named_by_content = PurePosixPath(path.replace("\\", "/")).parts[:1] == ("assets",)
        reply.headers["Cache-Control"] = (
            "public, max-age=31536000, immutable" if is_named_by_content else "no-cache"
        )
        return reply
