# How it is built and checked

## How it is built

```
Browser (React)  --/api, JSON, sign-in token-->  FastAPI  --SQLAlchemy Core-->  Postgres on Supabase
       |                                            |
       +--email and password--> Supabase Auth <-----+  public keys, to check tokens
```

This is the shared app. The local copy is the same code with a SQLite file in place of Postgres, and a stand-in in place of Supabase Auth. See [hosting.md](hosting.md) for both, the settings, Supabase and Render.

The server owns every rule in the requirements: stage changes, probabilities, dates, totals and deletions. The browser works some of them out too, only to show them at once: pipeline totals on a drop, and the probability and close date when a stage is chosen in the form. The server's figures always win.

### Libraries

| Need | Choice |
|---|---|
| Pages and addresses | React Router |
| Loading and saving data | TanStack Query |
| Tables | TanStack Table |
| Long lists | TanStack Virtual, which draws only the rows or cards near the part in view |
| Charts | Recharts for the line and bars; the funnel, open pipeline and small graphics are drawn for this app |
| Drag and drop | dnd-kit, which also supports the keyboard |
| Styling | Tailwind CSS, with only the brand's colors set up, as named values for each mode |
| Dialogs, lists to choose from and messages | Radix UI, with cmdk for searching inside a list |
| Icons | Lucide, plus four of the sidebar's icons drawn for this app |
| Fonts | Fontsource packages |
| Checking data on the server | Pydantic, which comes with FastAPI |
| Signing in from the browser | supabase-js |
| Checking sign-in tokens | PyJWT, with cryptography |
| Connecting to Postgres | psycopg |
| Creating and changing the tables | Alembic |
| Knowing South Africa's time zone on any computer | tzdata, because Windows has no list that Python can read |
| Starting both halves together | concurrently |
| Accessibility checks in the browser tests | axe |

### Code layout

```
backend/
  app.py          creates the app, and turns errors into replies
  config.py       the settings, from the environment
  sign_in.py      checks the token, and works out the person's name and initials
  db.py           database connection and first-time creation
  migrations/     each change to the tables, in order
  clock.py        decides today's date, in South Africa
  screens.py      hands out the built screens
  fields.py       general checks, such as web address and email
  crm/            sales: its tables, organizations, contacts, deals, pipeline,
                  activities, timelines, dashboard and search
  seed.py         sample data, and the reset
  tests/
frontend/src/
  api/            calls to the server
  components/     shared pieces: top bar, user menu, table, form, dialogs, labels
  lib/            sign-in, theme, formats, stages, chart arithmetic and movement
  pages/          the sign-in screen and "Page not found"
  pages/crm/      one folder per section, and shared/ for pieces several use
scripts/          what the npm commands run
e2e/              browser tests
stand-in/         takes the place of Supabase Auth in the local copy and the tests
data/             the local copy's database and sign-in keys, ignored by git
render.yaml       describes the web service to Render
```

Shared code never depends on sales code, except where the areas are joined together: `app.py`, `seed.py`, `routes.tsx`, the sidebar and the top bar's search box.

### Data

| Table | Columns |
|---|---|
| `organizations` | id, name, website, industry, notes |
| `contacts` | id, name, email, phone, job_title, organization_id, status |
| `deals` | id, name, organization_id, main_contact_id, stage, lost_from_stage, value, probability, close_date, position |
| `activities` | id, type, contact_id, deal_id, description, from_stage, to_stage, happened_at, follow_up_date, done |

Every table also has `created_at`, `created_by`, `updated_at` and `updated_by`.

- `created_by` and `updated_by` hold the person's email, in lower case, and are never blank. Names are worked out from it when shown, in one function on the server. There is no table of people, so a name outlives its account.
- Deleting an organization blanks `organization_id` on its contacts and deals. Deleting a contact blanks `main_contact_id`. Deleting a contact or deal deletes its activities. The database enforces this, so no code path can miss it.
- The shared app runs on Postgres. The local copy and the tests each run on a SQLite file of their own, so nothing may depend on one of the two: the same tables, rules and results on both.
- There are two exceptions to the stack's "no raw SQL" rule, because Core has no other way to ask: `PRAGMA foreign_keys=ON` on each SQLite connection, which makes it enforce links, and the migration step that turns on row level security in Postgres (R79).
- SQLite's own lower case handles only unaccented letters, so its connections are given one that handles them all, as Postgres does.
- The database also enforces that an activity has exactly one of `contact_id` and `deal_id`, and that stages, statuses, types, values and probabilities are valid.
- IDs are never used twice, so an old link can't open a different record.
- `value` and `probability` are whole numbers, so expected revenue is an exact number of cents.
- A stage change is an activity of type `stage_change`, always on a deal. Its text is made from `from_stage` and `to_stage`. Only the server can create one.
- `lost_from_stage` is set when a deal becomes Lost and cleared when it leaves Lost. It feeds the funnel.
- `position` is the card's order in its column. A move renumbers the affected columns.
- Dates are plain dates. Times are stored in UTC and shown in South African time. One function on the server decides "today", and one in the browser.
- Changes are made one at a time, even when two copies of the app share the database, such as Render's old and new ones during an update. Otherwise two people moving cards at once could scramble a column's order.
- Each action is saved as a whole or not at all, before the server replies. A stage change, its timeline entry and the new card order can't get out of step.
- Alembic's migrations create the tables and make every later change to them, so existing data is kept. They run each time the app starts, and do nothing if the tables are up to date.
- A new database gets its tables and sample data in one step, so an interrupted first start can't leave half of one. On Postgres that is one transaction. A SQLite file is built under another name, then renamed.

### API

| Address | Does |
|---|---|
| `GET, POST /api/organizations` | List, add |
| `GET, PATCH, DELETE /api/organizations/{id}` | View with linked records, edit, delete |
| `GET, POST /api/contacts` and `GET, PATCH, DELETE /api/contacts/{id}` | The same for contacts |
| `GET, POST /api/deals` and `GET, PATCH, DELETE /api/deals/{id}` | The same for deals |
| `GET /api/{organizations, contacts or deals}/{id}/delete-impact` | The numbers for the delete warning |
| `GET /api/{contacts or deals}/{id}/timeline` | Timeline, newest first |
| `GET /api/pipeline` | Columns, cards in order, and totals |
| `POST /api/deals/{id}/move` | Stage and place in the column; returns the updated pipeline |
| `POST /api/activities` and `PATCH, DELETE /api/activities/{id}` | Log, edit, mark done, delete |
| `GET /api/dashboard` | Everything the dashboard shows |
| `GET /api/search?q=` | Up to 5 organizations, contacts and deals, and how many match in each |
| `GET /api/me` | The signed-in person's email, name and initials |

- Every request carries the person's token from Supabase Auth. One check, in front of every route, tests its signature, its expiry and that it came from this Supabase project for a signed-in person with an email. Without a good one the reply is 401, including for an API address that doesn't exist. Nothing else in a request can say who it is from.
- The server checks signatures with the project's public keys. It fetches them from Supabase and keeps them, so most requests don't wait for it.
- Records and timeline entries come with the names of who added and last changed them.
- `PATCH` sends only the fields that changed. That is how the server tells a close date or probability chosen by the salesperson from one that was already there.
- `place` in a move counts from 0 at the top, after the card has been lifted out of its column. A place past the end means the bottom.
- Invalid data, including a field the server doesn't know, returns 422 with a message for each field. A missing record returns 404. A request from another website returns 403.
- FastAPI's own documentation pages are off, because they load files from the internet.

### Running the app

- `npm run dev` is the one command. If the libraries are missing or out of date it installs them first, which needs the internet. It then starts both halves and prints the address to open, `http://localhost:5173`. The server uses port 8000. This is the local copy: it ignores `.env` and never contacts Supabase. It prints the made-up emails and password to sign in with. The ui-check helper uses it.
- `npm start` runs the shared app as Render does, with the settings in `.env`: it builds the screens, then the server hands them out with the API from one address, `http://localhost:8000`. It says that this is the team's shared data. It uses the same port as the local copy's server, so only one of the two runs at a time.
- If Node.js, uv, a free port or, for `npm start`, a setting is missing, the command stops and says plainly what to do.
- The server reads its settings only from its environment, never from `.env`. The commands put them there: `npm start` and `npm run seed:shared` read `.env`, and `npm run dev` and `npm run seed` always use the local copy's own.
- The stand-in for Supabase Auth uses port 8003, and keeps its key beside the local copy's database.
- `ACCOUNTABLE_API_PORT`, `ACCOUNTABLE_WEB_PORT` and `ACCOUNTABLE_SIGN_IN_PORT` replace the usual ports, and `ACCOUNTABLE_DATA_FOLDER` the local copy's `data` folder, so the tests can run beside the app.
- The local copy's database is `data/local.db`, created on first start. `data/accountable.db`, which held the data before sign-in, is no longer used, and is left as it is.

### Ready for later

None of these are built now.

- **Roles and permissions**: every request passes one sign-in check, which is where they would go.
- **Other business areas**: everything specific to sales lives in `backend/crm/` and `frontend/src/pages/crm/`, so new areas such as ERP sit beside them.

## How it is checked

`npm test` runs everything below except the last two rows.

- The tests never contact Supabase, with or without the settings in `.env`. They give the app their own three settings, which win over the file, and stop if the database they are about to use isn't a SQLite file. They need no internet connection and no secrets.
- The browser tests and the local copy sign in through the real sign-in screen, against the stand-in, which runs on this computer with its own keys and made-up people. It makes the keys itself and keeps them out of git. It is a separate program that Render never starts, and the app itself has no switch that turns sign-in off.
- Every unit test takes less than a second on Brett's computer, including its setup.

| Area | Requirements | Main proof |
|---|---|---|
| Getting around, and closed to other websites | R1-R2, R82-R83 | `test_app.py`, `navigation.spec.ts` |
| Signing in and out, people, and who added what | R66-R72, R79-R80, R85 | `test_sign_in.py`, which also checks that every route refuses without a sign-in, and `sign-in.spec.ts`. Supabase's own settings are checked by hand |
| Search | R75-R78 | `test_search.py`, `search.spec.ts` |
| "Today" and times | R81 | `test_clock.py` and `format.test.ts`, with the computer set to other time zones |
| Saving, restarting and resetting | R3, R49-R53, R84, R86 | `test_seed.py`, `restart.spec.ts` |
| Tables, forms and record pages | R4-R16, R60-R61 | `test_validation.py` and the tests for each record, on the server, on the screens and in the browser |
| Deal rules | R17-R26 | `test_deal_rules.py`, `DealForm.test.tsx` |
| Pipeline | R27-R33 | `test_pipeline.py`, `Board.test.tsx`, `pipeline.spec.ts` |
| Activities and timelines | R34-R39 | `test_activities.py`, `activities.spec.ts` |
| Deleting | R40 | `test_deleting.py`, `DeleteDialog.test.tsx` |
| Dashboard | R41-R48 | `test_dashboard.py`, against a small set of data worked out by hand; `dashboard.spec.ts` |
| Speed | R54 | `test_speed.py`, which times the server |
| Themes | R65, R73-R74 | `dark-mode.spec.ts` |
| Contrast, names and labels | R56 | `accessibility.spec.ts`, in both modes |
| Clean console, nothing outside contacted | R58, R82 | Checked during every browser test |
| Look, brand and ease of use | R55-R57, Look and feel, Screens | `narrow-window.spec.ts`, for figures and words cut off or split at 1280 pixels wide. The rest by eye, in a walk-through of every screen in Chrome, in both modes |
| Working on Postgres, with real sign-in | R3, R66-R72, R75, R79-R80 | By hand, with `npm start` against Supabase |
