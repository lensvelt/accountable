# Status

The MVP, planned in `docs/changes/mvp/plan.md`, is built: all six phases. What's left is Brett's own walk-through, which is the final sign-off.

## Run it

1. Install [Node.js](https://nodejs.org) 24 or later, and [uv](https://docs.astral.sh/uv/getting-started/installation).
2. Open a terminal in this folder and run `npm run dev`. The first start needs the internet and can take a few minutes. Later starts don't need it.
3. Open http://localhost:5173 in Chrome.
4. Press Ctrl+C in the terminal to stop it.

The first start fills the app with sample data. After that, your changes are kept in `data/accountable.db`.

If it says a port is in use, Accountable is probably already open in another terminal.

## Check it

`npm run check` runs every check and every test, and lists what passed and failed. It takes about five minutes and needs Google Chrome. It uses its own ports and databases, so the app can stay open and your data isn't touched. Don't change anything in the app until it finishes, because one test fails if your data changes while it runs. The first run needs the internet, to download gitleaks.

- `npm run check:quick` leaves out the browser tests.
- `npm test` runs only the tests.
- `npm run format` tidies the code's layout.

If the libraries have changed, any of these installs them first. Close the app before that, because Windows won't replace files it has open.

## Automatic checks

- **Every git commit** tidies the layout of the files being committed, then checks their code, all the types, and for secrets. It takes a few seconds and stops the commit if something fails. The tests are left out. It's set up in `lefthook.yml` and installed with the libraries.
- **Every time Claude Code finishes a turn**, it runs `npm run check:quick`, which takes over a minute. It skips this if no files have changed since it last ran, other than files git ignores. If that fails, Claude Code is sent back once to fix it, then allowed to stop.
- **Claude Code can't edit `.env`**. Its editing tools are always blocked. Terminal commands are recognised by their wording, so an unusual one could get past.

The last two of these are in `.claude/hooks/` and switched on in `.claude/settings.json`. They don't work in other coding agents.

**Every push to GitHub**, on any branch, looks for secrets and then runs `npm run check:quick` on GitHub's own computer. That leaves out the browser tests, so run `npm run check` on your own computer before merging. It's set up in `.github/workflows/ci.yml`.

## Subagents

Claude Code has two helpers for this project, in `.claude/agents/`. Both run on Sonnet, and both report without changing any code. Ask for one by name, such as "use the reviewer on this branch".

- **reviewer** checks a branch against `docs/REVIEW.md` and lists its findings by severity. `.claude/hooks/reviewer-read-only.mjs` blocks any command that could change something.
- **ui-check** opens every page in the browser, in both modes, and compares it with the brand skill and the spec. Start the app first. Its screenshots go in `.playwright-mcp/`, which git ignores. It is told not to change your records, but nothing blocks it from doing so.

## Reset it

`npm run seed` replaces everything with fresh sample data. It works with the app open or closed, and **wipes any changes you have made**. Run it before a demo, because the sample dates are set relative to the day it runs.

## What's done

- **Dashboard**: headline figures, revenue and deals won by month, open pipeline, sales funnel, follow-ups and recent activity.
- **Organizations, Contacts and Deals**: search, sort, add, edit and delete, and a page for each record. Contacts and deals also have a timeline of notes, calls, emails and stage changes.
- **Pipeline**: a board where deals are dragged between stages by mouse or keyboard.
- **Light and dark mode**: a button at the top right of every page. The browser remembers the choice, and light is the default. Every color is set for both modes in `frontend/src/theme.css`.
- **Start, test and reset commands**, and sample data.
- **One command for every check**: formatting, code quality, types, secrets, and tests covering at least 80% of the lines in the server and in the screens.
- **Automatic checks**: on every git commit, every Claude Code turn and every push to GitHub, and a guard on `.env`.
- **Documents ready for future changes**: `docs/spec.md` sums up the whole product as it stands, with the detail in one file for each area in `docs/specs/`, and each change has its own folder in `docs/changes/`.

Not included, as agreed: everything under "Not included" in `docs/spec.md`, such as sign-in and hosting.

## Good to know

- ESLint gives one warning, about TanStack Virtual in `Column.tsx`. It matters only to apps that use the React Compiler, which this one doesn't, and it doesn't fail the check.
- The server answers only to this computer, and refuses requests from other websites.
- Date boxes show dates in the computer's own format. Everywhere else they read like `Mar 14, 2026`, except in the dashboard's Follow-ups and Recent activity. As in the chosen mockup, those leave out this year, such as `Mar 14`, and show only the time for today.
- The Deals table starts with the earliest close date, as the spec asks, so old closed deals come first.
- Large replies could lose their end on Windows when passed from the server to the screens. Connections are now kept open to prevent it, and `e2e/large-lists.spec.ts` checks it. See `frontend/vite.config.ts`.
- On Brett's computer, replies between local programs sometimes stall when many are sent at once. A bare test server with none of Accountable's code does it too, so the cause is outside the app. Avast is suspected, but not confirmed. It can make the browser tests fail with `socket hang up`.
- Small additions to the plan: `backend/crm/records.py` and `frontend/src/pages/crm/shared/` hold code used by several sales pages, and TanStack Virtual draws only the rows in view in long lists.
- dnd-kit's "sortable" add-on, listed in the plan, wasn't needed, so it isn't installed.
- Moving to a hosted database such as Supabase's Postgres has not been started. The app refuses any database address that isn't a SQLite file. Moving would need a Python driver, code to create the tables there, and a trial run.
- Starlette suggests replacing `httpx`, used only by the server tests, with `httpx2`. `httpx` still works, so that one notice is silenced in `pyproject.toml`.
- The dashboard and pipeline were compared with the chosen mockup pixel by pixel, using the mockup's own data, and match. One difference is deliberate: below about 1,540 pixels wide, the small graphics beside the headline figures are slightly smaller than the mockup's, so figures over $1 million don't touch them.
- The dashboard's date and the pipeline's Add deal button have since moved up level with the page title, beside the button for light and dark mode. On a record with a long name, Edit and Delete sit level with the name's first line. Otherwise light mode looks as it did before dark mode was added, compared pixel by pixel.
- The name the browser stores the mode under is written in both `frontend/index.html` and `frontend/src/lib/mode.ts`, because the first runs before the app's code loads. If they ever differ, the tests fail.
- The menu's icons are drawn in `frontend/src/components/icons.tsx` to match the mockup. The others are Lucide's.
- Tested on Windows. The checks on GitHub also run on Linux, but without the browser tests. Mac is untried.

## Review of January 1, 2027

The branch was reviewed against `docs/REVIEW.md`. All ten findings are fixed. Each fix to the code has a test that fails without it.

Important:

1. Fixed - Typing a date into "When it happened" could save the wrong date, when the month or day began with 0.
2. Fixed - Other pages on the same computer could read project files, including the database, while the app was open.
3. Fixed - Going Back to a searched table showed an empty search box and every row.
4. Fixed - Going Back to a table of more than 200 rows lost your place.
5. Fixed - If a pipeline move failed to save, a second quick move could be lost without a message.

Found later by `npm run check`, and fixed: typing a date into "When it happened" could save the wrong date if the clock's minute changed on the way.

Nits:

1. Fixed - "Describe what happened." stayed on screen after a description was typed.
2. Fixed - A deal form with several mistakes didn't show them all at once.
3. Fixed - This file said every date shows its year, but some on the dashboard don't.
4. Fixed - `backend/db.py` had code for a hosted database, which the spec says not to build yet.
5. Fixed - A broken character in text gave a general error instead of a message beside the field.

Still to check: page speed with 2,000 records on an idle computer, and the libraries for known security problems.
