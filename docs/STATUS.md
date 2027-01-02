# Status

The MVP is built, and its final sign-off, Brett's own walk-through, isn't recorded here yet. Now it is being made ready for a team, as planned in `docs/changes/multi-user/plan.md`:

- **Phase 1, sign-in and the database**: built, and passing every automatic check. It hasn't been tried on a real Supabase project yet. That needs the setup below.
- **Phase 2, search**: built, and passing every automatic check. Also untried on a real Supabase project.
- **Phase 3, the user menu and themes**: built, and passing every automatic check.
- **Render**: `render.yaml` is written and set to the Frankfurt region, but nothing has been deployed.

## Run it

Accountable runs in two ways, which never share data. `docs/specs/hosting.md` says more.

### The local copy, for trying things out

1. Install [Node.js](https://nodejs.org) 24 or later, and [uv](https://docs.astral.sh/uv/getting-started/installation).
2. Open a terminal in this folder and run `npm run dev`. The first start needs the internet and can take a few minutes. Later starts don't need it.
3. Open http://localhost:5173 in Chrome, and sign in as one of the made-up people. The terminal shows their emails and the password.
4. Press Ctrl+C in the terminal to stop it.

The first start fills it with sample data. After that, your changes are kept in `data/local.db`. Anything from before sign-in was added is still in `data/accountable.db`, which the app no longer uses.

### The shared app, on the team's data

1. Set up Supabase, once, as below.
2. Run `npm start`, and open http://localhost:8000. Sign in with an account you added in Supabase.

Everyone sees the changes you make there. It also brings the shared tables up to date, so don't run it from a branch that changes them until that branch is ready for the team.

If it says a port is in use, Accountable is probably already open in another terminal.

## Set up Supabase

Supabase moves its menus around, so a name may differ slightly.

1. At [supabase.com](https://supabase.com), create a project. Note its region, because Render has to use the same one. Save the database password it gives you.
2. Under Authentication, in the sign-in settings, turn off "Allow new users to sign up" and anonymous sign-ins.
3. Under Authentication, Users, add each person with an email and a password, and choose to confirm them automatically.
4. In this folder, open the file called `.env` in a text editor, and add these three lines, with your own values after each `=`:
   - `DATABASE_URL=` the **session pooler** address, from the Connect button at the top of the project. Put the database password in place of `[YOUR-PASSWORD]`. If the password has symbols such as `@`, `#` or `/`, choose one with only letters and numbers instead.
   - `SUPABASE_URL=` the project's address, such as `https://abcd.supabase.co`, from the same place.
   - `SUPABASE_PUBLISHABLE_KEY=` the publishable key, from the project's API keys. Never use a secret key here, because anyone can read this one.
5. Run `npm start`. The first start creates the tables and fills them with sample data.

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

`npm run seed` replaces everything in the local copy with fresh sample data. It works with the app open or closed, and **wipes any changes you have made**. Run it before a demo, because the sample dates are set relative to the day it runs.

`npm run seed:shared` does the same to the **team's** data in Supabase. It asks you to type `wipe` first. There is no undo.

## What's done

- **Dashboard**: headline figures, revenue and deals won by month, open pipeline, sales funnel, follow-ups and recent activity.
- **Organizations, Contacts and Deals**: search, sort, add, edit and delete, and a page for each record. Contacts and deals also have a timeline of notes, calls, emails and stage changes.
- **Pipeline**: a board where deals are dragged between stages by mouse or keyboard.
- **Light and dark mode**: Light, Dark or System, chosen in the user menu. System follows the device. The browser remembers the choice, and Light is the default. Every color is set for both modes in `frontend/src/theme.css`.
- **Sign-in**: an email and password, checked by Supabase. Nothing can be seen or changed without it. A round button with your initials, at the top right of every page, opens a menu with your name, the theme and Sign out.
- **Search**: a box in the top bar on every page finds organizations, contacts and deals by part of their name.
- **Who did what**: each record's page says who added it and who last changed it, and each timeline entry says who added it.
- **South African time**: every date and time, and "today", wherever the computer is.
- **Two kinds of database**: Postgres on Supabase for the team, and a SQLite file for the local copy and the tests.
- **Start, test and reset commands**, and sample data.
- **One command for every check**: formatting, code quality, types, secrets, and tests covering at least 80% of the lines in the server and in the screens.
- **Automatic checks**: on every git commit, every Claude Code turn and every push to GitHub, and a guard on `.env`.
- **Documents ready for future changes**: `docs/spec.md` sums up the whole product as it stands, with the detail in one file for each area in `docs/specs/`, and each change has its own folder in `docs/changes/`.

Not included, as agreed: everything under "Not included" in `docs/spec.md`, such as roles and password resets.

## Good to know

- ESLint gives one warning, about TanStack Virtual in `Column.tsx`. It matters only to apps that use the React Compiler, which this one doesn't, and it doesn't fail the check.
- The server answers only to this computer, or to its own address on Render, and refuses requests from other websites.
- Date boxes show dates in the computer's own format. Everywhere else they read like `Mar 14, 2026`, except in the dashboard's Follow-ups and Recent activity. As in the chosen mockup, those leave out this year, such as `Mar 14`, and show only the time for today.
- The Deals table starts with the earliest close date, as the spec asks, so old closed deals come first.
- Large replies could lose their end on Windows when passed from the server to the screens. Connections are now kept open to prevent it, and `e2e/large-lists.spec.ts` checks it. See `frontend/vite.config.ts`.
- On Brett's computer, replies between local programs sometimes stall when many are sent at once. A bare test server with none of Accountable's code does it too, so the cause is outside the app. Avast is suspected, but not confirmed. It can make the browser tests fail with `socket hang up`.
- Small additions to the plan: `backend/crm/records.py` and `frontend/src/pages/crm/shared/` hold code used by several sales pages, and TanStack Virtual draws only the rows in view in long lists.
- dnd-kit's "sortable" add-on, listed in the plan, wasn't needed, so it isn't installed.
- The automatic tests use SQLite only. The server was also tried by hand on a real Postgres database on Brett's computer: first starts at the same moment, pipeline moves at the same moment, alphabetical order, search, both resets and `npm start`. Supabase itself is untried.
- The tables are created by `backend/migrations/`. Once Supabase has run `0001_first_tables.py`, never edit it. Any later change to the tables is a new file beside it.
- The three groups of browser tests each keep their own Playwright cache, in `.cache/`. Sharing one made a group fail on Windows when two wrote the same file.
- `npm start` warns that one of the built files is over 500 kB. It is only advice about loading speed.
- Starlette suggests replacing `httpx`, used only by the server tests, with `httpx2`. `httpx` still works, so that one notice is silenced in `pyproject.toml`.
- The dashboard and pipeline were compared with the chosen mockup pixel by pixel, using the mockup's own data, and match. One difference is deliberate: below about 1,540 pixels wide, the small graphics beside the headline figures are slightly smaller than the mockup's, so figures over $1 million don't touch them.
- The dashboard's date and the pipeline's Add deal button have since moved up level with the page title, and the top bar has been added above it.
- The name the browser stores the mode under is written in both `frontend/index.html` and `frontend/src/lib/mode.ts`, because the first runs before the app's code loads. If they ever differ, the tests fail.
- The menu's icons are drawn in `frontend/src/components/icons.tsx` to match the mockup. The others are Lucide's.
- Tested on Windows. The checks on GitHub also run on Linux, but without the browser tests. Mac is untried.

## Review of January 2, 2027

The `multi-user` branch was reviewed against `docs/REVIEW.md`, before any of it was committed. Nothing had to be fixed before the merge. All five nits are fixed:

1. Fixed - An older kind of Supabase secret key could have been built into the screens if it was pasted in by mistake. Both kinds are now refused.
2. Fixed - The search list could open after you had moved on, if its results were slow.
3. Fixed - After signing out and in again across two tabs, a tab could miss the message that a sign-in had ended by itself.
4. Fixed - The focus ring's contrast wasn't tested on the menu and lists.
5. Fixed - One server test depended on a library's private details.

A second review, of the whole branch once it was committed, found nothing that had to be fixed before the merge. Its four nits aren't fixed yet:

1. The database address, with its password, would be built into the screens if it was pasted into `SUPABASE_URL` or `SUPABASE_PUBLISHABLE_KEY`. See `frontend/src/lib/browserSettings.ts`.
2. A badly formed `DATABASE_URL` can show part of the password in the error. See `read_address` in `backend/db.py`.
3. If Supabase's reply with its sign-in keys is cut off just after the app starts, people can be signed out instead of asked to try again. See `backend/sign_in.py`.
4. Search lists names starting with an accented letter after Z. The plan chose this, but R76 says alphabetical.

It also suspected, without confirming, that starting offline with an expired sign-in leaves the page empty for up to 30 seconds.

The ui-check helper also looked at every page in both modes. A long deal name in a contact's timeline was squeezed by the new names beside it, and is fixed. It also found these, which were there before this branch and aren't fixed:

- At 1280 pixels wide, the Contacts table cuts off every email and some job titles, organizations and names. At 1440, Contacts still cuts off most emails.
- Figures over a billion dollars spill out of their shapes on the dashboard and pipeline at 1280.
- Pointing at a month in "Deals won by month" fades the other bars' counts until they are hard to read.

A second ui-check, signed in, found that at 1280 the Deals table cut off larger values, late dates and some names, and that words on the pipeline's cards broke in the middle. Those are fixed, and `e2e/narrow-window.spec.ts` checks the figures, dates and card words. It also found these, which aren't fixed:

- On an organization's page, the "contacts" and "deals" headings sit slightly lower than "Details".
- In timelines, the name and date drop to a second line on some stage changes and not others.

Still to check: page speed with 2,000 records on an idle computer and on Supabase, and the libraries for known security problems.
