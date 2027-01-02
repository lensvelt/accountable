# Plan: sign-in, search and a user menu

How to build what `intent.md` asks for and `docs/spec.md` describes. The requirements are in the area files, mainly `sign-in.md` (R66-R74, R85), `search.md` (R75-R78), `hosting.md` (R79-R80), `general.md` (R81-R83) and `sample-data.md` (R84, R86).

The approach: the app has one way of working, with real sign-in and real settings, and no switch that turns sign-in off. The local copy and the tests give it different settings: a SQLite file, and a small stand-in program that answers as Supabase Auth does.

## Files that change

There are seven parts. Every file belongs to one part for the whole change, and only that part's agent edits it. An agent that needs something in another part's file asks for it. Files marked (new) don't exist yet.

### Part 1: Server

Everything in `backend/`, with `pyproject.toml` and `uv.lock`.

- `config.py`: `DATABASE_URL`, `SUPABASE_URL`, the ports, and the address Render gives the app. Reads only the environment, never `.env`.
- `sign_in.py` (new): checks the token, and works out the person, their name and their initials.
- `db.py`: connects to SQLite or Postgres, brings the tables up to date, and makes one change at a time even across two copies of the app.
- `migrations/` (new): Alembic's setup and the first migration, which creates the four tables and turns on row level security.
- `clock.py`: "today" in South Africa.
- `fields.py`: refuses the invisible "null" character, which SQLite stores and Postgres rejects.
- `screens.py` (new): hands out the built screens, and nothing else from the project.
- `app.py`: the sign-in check in front of every API route, `GET /api/me`, the built screens, the addresses it answers to, and search.
- `crm/tables.py`, `crm/records.py`: `created_by` and `updated_by`, and the names shown for them.
- `crm/organizations.py`, `contacts.py`, `deals.py`, `pipeline.py`, `activities.py`, `timeline.py`: pass on who is making the change.
- `crm/search.py` (new): the search.
- `seed.py`: the three colleagues, South African time, and the shared reset with its typed confirmation.
- `tests/`: `test_sign_in.py`, `test_db.py`, `test_clock.py`, `test_screens.py` and `test_search.py` (all new), and changes to `conftest.py`, `test_app.py`, `test_seed.py`, `test_speed.py`, `test_validation.py` and the tests for each kind of record.

### Part 2: Running the app

- `stand-in/server.mjs` (new): takes the place of Supabase Auth, using only what comes with Node.js.
- `stand-in/people.json` (new): the three made-up emails and their shared password.
- `scripts/local.mjs` (new): the local copy's settings. Its database is always a SQLite file, so it can't be pointed at Supabase.
- `scripts/shared.mjs` (new): reads `.env` for the shared app, and says plainly what is missing.
- `scripts/ports.mjs` (new): the port checks now in `dev.mjs`, shared with `npm start`.
- `scripts/start.mjs`, `scripts/seed-shared.mjs` (new): `npm start` and `npm run seed:shared`.
- `scripts/dev.mjs`, `seed.mjs`, `code.mjs`, `tests.mjs`: three programs instead of two, the local settings, and checks that cover `stand-in/`.
- `package.json`, `frontend/package.json`, `package-lock.json`: the new commands, and supabase-js.
- `playwright.config.ts`, `frontend/vite.config.ts`, `lefthook.yml`.
- `render.yaml` (new).
- `.claude/agents/ui-check.md`: how to sign in, and later the theme menu.

`.github/workflows/ci.yml` stays as it is, because CI needs no secrets.

### Part 3: Screens - sign-in, top bar and user menu

In `frontend/`:

- `src/lib/signIn.ts` and its test (new): the only file that uses supabase-js.
- `src/pages/SignInPage.tsx` and its test (new).
- `src/api/me.ts` (new): who is signed in.
- `src/api/client.ts`, with `client.test.ts` (new): sends the token, and deals with a refusal.
- `src/components/TopBar.tsx` and its test (new).
- `src/components/UserMenu.tsx` and its test (new).
- `src/main.tsx`, `src/routes.tsx`, `src/routes.test.tsx`: the sign-in screen when signed out, and the top bar when signed in.
- `src/lib/mode.ts`, `src/lib/mode.test.ts`, `index.html`: three themes instead of two modes.
- `src/components/Page.tsx`, `Loaded.tsx`, `Loaded.test.tsx`: lose the dark mode button.
- `src/components/ModeToggle.tsx` and its test: deleted.
- `src/theme.css`, `src/theme.test.ts`, `src/test-setup.ts`.

### Part 4: Screens - records and dates

In `frontend/src/`:

- `api/types.ts`, `test-utils.tsx`: who added and last changed each record.
- `lib/format.ts` and its test: South African time.
- `pages/crm/shared/`: `Details.tsx`, `Timeline.tsx`, `ActivityForm.tsx`, `ActivityDialog.tsx` and their tests.
- `pages/crm/`: `OrganizationPage.tsx`, `ContactPage.tsx`, `DealPage.tsx` and their tests.
- `components/DataTable.tsx`, `pages/crm/pipeline/PipelinePage.tsx`: make room for the top bar.
- `OrganizationsPage.test.tsx`, `RecentActivity.test.tsx`: the one-second limit, and South African time.

### Part 5: Screens - search box

- `frontend/src/api/search.ts` (new)
- `frontend/src/pages/crm/search/SearchBox.tsx` and its test (new)

### Part 6: Browser tests

Everything in `e2e/`.

- `sign-in.spec.ts` and `search.spec.ts` (new).
- `fixtures.ts`: signs in, and sends the token with requests the tests make themselves.
- `dashboard.spec.ts`, `large-lists.spec.ts`, `navigation.spec.ts`, `pipeline.spec.ts`: use that, because their own requests would now be refused.
- `dark-mode.spec.ts`: rewritten for the menu.
- `restart.spec.ts`, `accessibility.spec.ts`, `activities.spec.ts`.

### Part 7: Documents

Edited only by the main session.

- `docs/STATUS.md`, `docs/TECH_STACK.md`.
- `docs/specs/architecture.md`: the small additions listed in phase 1, step 1. Other area files only if building shows something in them is wrong, and Brett is asked first.

## Order of work

Each phase ends with `npm run check` passing, `docs/STATUS.md` updated and a commit. The next phase starts after that. Agents working side by side run only their own part's tests. The main session joins the parts and runs the full check, because the browser tests share ports.

### Phase 1: Sign-in and the database

1. **Main session: agree what joins the parts**, so that they can be built side by side.
   - Settings: the three in `hosting.md`, plus `ACCOUNTABLE_SIGN_IN_PORT` for the stand-in (8003, and 8004 upwards in the tests) and `ACCOUNTABLE_DATA_FOLDER` for where the local copy keeps its database and keys. `ACCOUNTABLE_DATABASE_URL` goes.
   - `GET /api/me` returns `email`, `name` and `initials`.
   - Records and timeline entries carry `created_at`, `created_by_name`, `updated_at` and `updated_by_name`. The last is blank until someone changes the record.
   - Write the new settings, `tzdata` and the scripts' reading of `.env` into `architecture.md`.
2. **Parts 1 and 2: add the libraries.** All are the spec's choices except `tzdata`.
   - supabase-js: keeps people signed in and renews their pass, across tabs. Easy to get wrong by hand.
   - PyJWT with cryptography: checks signatures. Never hand-written.
   - psycopg: SQLAlchemy can't reach Postgres without a driver.
   - Alembic: changes tables without losing the team's data.
   - tzdata: Windows has no list of time zones that Python can read.
3. **Part 1: the database.** First on SQLite, with every existing test passing, then the Postgres differences listed under Risks.
4. **Part 1: the sign-in check, then who added what.** Adding or changing a record requires the person, so no route can leave it out. Sample deals show their last stage change as their last change.
5. **Part 1: "today" in South Africa, the built screens, and both resets.**
6. **Part 2, beside steps 3 to 5: the stand-in and the commands.** The stand-in's keys are kept in the data folder, so people stay signed in when the app restarts.
7. **Part 3, beside them: the sign-in screen and the top bar.** The bar has a plain "Sign out" button for now, and the dark mode button stays where it is until phase 3.
8. **Part 4, beside them: who added each record, South African time, and room for the top bar.**
9. **Part 6: the browser tests**, once parts 1 to 4 are joined.
10. **Brett: set up Supabase**, with step-by-step help. Turn off sign-ups and anonymous sign-ins, add two people, and fill in `.env`. Claude Code can't edit that file.
11. **Brett and the main session: try it on Supabase** with `npm start`, using the first list under "By hand" below. This comes now, not at the end, because Postgres is the biggest unknown.

### Phase 2: Search

1. **Main session:** agree the reply. Each of the three groups has up to 5 `results`, each with `id`, `name` and `detail`, and a `total`.
2. **Part 1:** `crm/search.py`, its line in `app.py`, and its tests.
3. **Part 5, beside it:** the search box, built on cmdk and Radix like the existing record picker.
4. **Part 3:** put the box in the top bar.
5. **Part 6:** `search.spec.ts`, and the accessibility checks with the list open.
6. **Main session:** search on Supabase with `npm start`, including an accented name and `%`.

### Phase 3: User menu

1. **Part 3: the themes.** The choice is stored under the same name as now, so anyone already using dark mode keeps it. `index.html` works out System before anything is drawn.
2. **Part 3: the menu**, in place of the "Sign out" button. Remove the dark mode button everywhere.
3. **Part 2:** update `ui-check.md` for the menu.
4. **Part 6:** rewrite `dark-mode.spec.ts`, and check accessibility with the menu open.
5. **Main session:** run ui-check on every page in both modes, and fix what it finds.

### Before the merge

1. Run the reviewer on the branch and fix its findings.
2. Brett creates the Render service from `render.yaml` and types in the three settings. Go through the second list under "By hand".
3. Follow `docs/IMPROVE.md`.

## Risks

**The team's data**

- **A test or the local copy reaches Supabase.** The server never opens `.env`; only `npm start` and `npm run seed:shared` do. The local settings replace all three, even if the terminal already has them. The server tests stop if the database isn't SQLite.
- **The wrong reset is run.** `npm run seed` refuses anything but a SQLite file. The shared reset needs `wipe` typed by a person.
- **The first migration changes after Supabase has used it.** From phase 1, step 11, it is frozen. Any later change to the tables is a new migration.

**SQLite and Postgres behave differently**

The automatic tests only run on SQLite, so these could pass every test and still fail for the team:

- **Alphabetical order.** Postgres can ignore spaces and punctuation when sorting. Both are told to use the same order.
- **Accented letters.** SQLite's own lower case misses them, so it is given one that doesn't.
- **Two changes at once.** Today's lock works only inside one copy of the app. Postgres gets a lock that all copies share, which also stops two copies both creating the tables.
- **Connections.** Supabase's free plan allows few, and closes quiet ones. The app keeps a small number and tests each before using it.

To narrow the gap, unit tests check the SQL written for Postgres without needing a Postgres server. The rest is checked by hand.

**Sign-in**

- **Signing out everywhere.** supabase-js signs a person out of every browser unless told otherwise. The spec says this browser only.
- **Being signed out by a bad connection.** A failed renewal because the internet dropped must not look like a removed account. If the server can't fetch Supabase's public keys it replies "try again", not "signed out".
- **Made-up tokens.** One naming an unknown key could make the server ask Supabase for keys each time, so it asks at most once every so often. Only asymmetric signatures are accepted.
- **The stand-in differs from Supabase.** It covers only the few requests supabase-js makes here. The hand check in phase 1 covers the real one.

**The screens**

- **The top bar covers things.** Table headings, the pipeline's height and jumps to a focused field all assume nothing is above them. Part 4 changes the first two, and part 3 the last.
- **Old search results.** While a reply is on its way, results for earlier typing are hidden, not left showing.
- **Wrong advice when the server doesn't answer.** Today's message tells people to check that it is running, which makes no sense on the web. Part 3 rewords it.

**Render**

- **Its usual Python is too new**, so `render.yaml` sets 3.12. Its documents don't say how a Python service chooses its Node.js version, so the first deploy has to show that it is 24 or later.
- **Its check that the app is up could be refused** as an unknown address. Render says it uses the `onrender.com` name, which the app accepts. The first deploy confirms it.

**Speed of the tests**

- Two existing tests take over a second on Brett's computer: "an emptied app stays empty" (1.9 seconds) and "a new organization is saved, then listed" (1.1 seconds). Parts 1 and 4 fix them without checking less.
- The server's speed test takes 0.8 seconds already, so search gets a test of its own.
- Screen tests look two to four times slower when every core is busy, so time them one file at a time.

## Proof

### Server unit tests

- `test_sign_in.py`
  - Every API route, found from the app's own list, refuses without a token. So does an API address that doesn't exist. (R66, R83)
  - Refused: an expired token, a wrong signature, another project's token, an unsigned one, an anonymous person, and one with no email.
  - Keys that can't be fetched give "try again", not "signed out". Unknown keys don't cause repeated fetching.
  - Names and initials: dots, hyphens, underscores, `+`, one word, capitals. (R69)
  - Adding, editing, moving and marking done record the right person. Reordering, and links blanked by a deletion, don't. Naming someone in a request is refused. (R70)
  - Names stay after an account is removed, and one person's edit keeps another's change to a different field. (R71, R72)
- `test_db.py`
  - The migrations create exactly the tables in `tables.py`.
  - The SQL for Postgres turns on row level security for every table, including Alembic's own. (R79)
  - Starting twice changes nothing, and an interrupted first start leaves nothing behind. (R3, R49)
- `test_clock.py`: "today" just before and after midnight in South Africa, with the computer in other time zones. (R81)
- `test_screens.py`: page addresses open the app, a missing file gives 404, and no project file such as `.env` can be fetched. (R2, R83)
- `test_app.py`: a missing setting is named, other addresses and websites are refused, and Render's address is accepted only on Render. (R82, R83)
- `test_search.py`: part of a name, any case, accents, `%` and `_`, spaces, starts-with first, 5 in each group with the total, and only names searched. (R75, R76)
- `test_seed.py`: sample records have the three colleagues, who match the stand-in's people. `npm run seed` refuses Postgres. The shared reset stops without `wipe`, and never prints the password. (R53, R84, R86)
- `test_speed.py`: every page, and search, within half a second with 2,000 of each record. (R54)
- `test_validation.py`: the null character gets a message beside its field.

### Screen unit tests

- `signIn.test.ts`, `client.test.ts`: the token goes with every request. A refusal renews it once, then shows the sign-in screen. Losing the connection doesn't sign anyone out. Signing out affects this browser only. (R68)
- `SignInPage.test.tsx`: each message in the spec, the email kept after a failure, and the button off while signing in. (R67)
- `routes.test.tsx`, `TopBar.test.tsx`: signed out, every address shows only the sign-in screen. Signed in, the top bar is on every page. (R66)
- `Details.test.tsx` (new), `Timeline.test.tsx`: who added and last changed a record, with the second left out until there is one. (R71)
- `format.test.ts`, `ActivityForm.test.tsx`, `ActivityDialog.test.tsx`: dates and times shown and typed in South African time, in other time zones. (R81)
- `SearchBox.test.tsx`: groups and "more" counts, arrow keys, Enter, Escape, nothing found, a failure, and a slow old reply that is ignored. (R76-R78)
- `UserMenu.test.tsx`, `mode.test.ts`: name, email and themes. System follows the device while the app is open. The menu stays open after a choice, and themes work with storage blocked. (R73, R74)
- `theme.test.ts`: contrast for the new text and surfaces, in both modes. (R56)

### End-to-end tests

- `sign-in.spec.ts`: signed out on every page, a wrong password, signing in to the address asked for, staying signed in after a refresh, signing out in two tabs at once, an ended sign-in, and two people each shown on what they added. (R66-R72)
- `search.spec.ts`: finds an organization, a contact and a deal by part of a name in any case, and opens each by mouse and keyboard. (R75-R77)
- `dark-mode.spec.ts`: the three themes, remembered after a refresh and signing out, System following the device, and no flash of the wrong mode. (R65, R73, R74)
- `restart.spec.ts`: changes and the sign-in survive a restart, a reset works, and the local copy ignores shared settings it is given. It also checks that `data/local.db` and `data/accountable.db` don't change. (R3, R53, R85)
- `activities.spec.ts`: a call logged with the browser set to another time zone shows South African time. (R81)
- `accessibility.spec.ts`: adds the sign-in screen, the open search list and the open menu, in both modes. (R56)
- The other files run as before, signed in. Every browser test still fails on a console error or a request that leaves the computer. (R58, R82)

### The whole check

- `npm run check` passes with the settings in `.env`. CI, which has no `.env`, passes `npm run check:quick`.
- It passes once more with the internet off, after the libraries are installed. This shows that nothing reaches Supabase.
- Every unit test is under a second, from pytest's and Vitest's own timings.

### By hand

With `npm start`, on Supabase:

1. It says that this is the team's shared data, and the sample data appears.
2. Sign in as each of two people, add and edit one of each record, and see the right names.
3. Two people move pipeline cards at the same time, and the order stays right.
4. Supabase's public Data API, asked with the publishable key, returns no records. Trying to create an account is refused. (R79, R80)
5. Remove a test account, and see its sign-in end and its name stay.
6. `npm run seed:shared` stops when anything but `wipe` is typed, and resets when it is.

On Render:

1. The app opens at its `onrender.com` address, and signing in, search and the menu work.
2. Deploying again keeps the data.
