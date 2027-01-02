This project will use the following high level technical stack:

1. Node.js 26, the current LTS (24 or later works) / TypeScript for the frontend, using React and Vite, in `frontend/`
2. Python 3.12 for the backend using uv, with FastAPI, in `backend/`, with `pyproject.toml` and `uv.lock` at the repo root

The frontend gets its data from the backend's JSON API. The team's data is in Postgres on Supabase, and the local copy's in a SQLite file. Both are reached with SQLAlchemy Core, with no raw SQL beyond what Alembic's migrations need, and filled with the sample data when new.

Supabase Auth signs people in, through supabase-js in the browser. The backend checks each request with PyJWT. The local copy and the tests use `stand-in/` in its place. Render runs the shared app, as set out in `render.yaml`. `docs/specs/architecture.md` and `docs/specs/hosting.md` hold the detail.

Prefer popular, well-supported libraries to custom code, such as for the data tables, the charts and the drag-and-drop pipeline. Don't hand-roll what a mature library does well.

Commands are npm scripts in a `package.json` at the repo root, with `frontend/` as an npm workspace, so they work the same on Mac, Linux and Windows:

- `npm run dev` starts the local copy: the backend, the frontend and the stand-in for Supabase Auth
- `npm start` builds the screens and runs the shared app on the team's data
- `npm test` runs all the tests and fails if any test fails, or if the unit tests cover less than 80% of the lines in the server or in the screens
- `npm run check` runs all the checks below, then `npm test`
- `npm run check:quick` is the same without the end-to-end tests
- `npm run format` fixes the formatting
- `npm run seed` resets the local copy to the sample data
- `npm run seed:shared` does the same to the team's data, once `wipe` is typed

`docs/STATUS.md` says how to run the app. `README.md` is the course's own guide, so leave it as it is.

The code is checked with:

1. Prettier and ESLint for the frontend, the end-to-end tests and the scripts, with the recommended TypeScript, React Hooks and accessibility rules
2. ruff for the backend's formatting and code
3. tsc for the frontend's types and ty for the backend's
4. gitleaks for secrets, in the whole git history and in every file git doesn't ignore. `scripts/secrets.mjs` downloads it into `.cache/`

lefthook runs the formatters, the linters, the type checks and gitleaks before each git commit, as set out in `lefthook.yml`.

GitHub Actions runs gitleaks and then `npm run check:quick` on Linux after every push, as set out in `.github/workflows/ci.yml`. The end-to-end tests run only on your own computer, with `npm run check` or `npm test`.

No function may have a cyclomatic complexity over 15.

The root `package.json` has TypeScript 6 as well as the frontend's own TypeScript 7, because typescript-eslint doesn't support 7 yet. It also lets the accessibility rules run with ESLint 10, which they work with but don't list yet.

Testing will cover:

1. Unit tests for the frontend, using Vitest
2. Unit tests for the backend, using pytest
3. End-to-end tests of the whole app in a browser, in `e2e/`, using Playwright Test (`@playwright/test`) with the installed Google Chrome. They start the app themselves, so `npm test` needs nothing else running.

The tests use a database of their own, so running them never changes your data.
