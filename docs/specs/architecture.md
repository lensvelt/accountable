# How it is built and checked

## How it is built

```
Browser (React)  --/api, JSON-->  FastAPI  --SQLAlchemy Core-->  SQLite file
```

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
| Starting both halves together | concurrently |
| Accessibility checks in the browser tests | axe |

### Code layout

```
backend/
  app.py          creates the app, and turns errors into replies
  config.py       database location and port
  db.py           database connection and first-time creation
  clock.py        decides today's date
  fields.py       general checks, such as web address and email
  crm/            sales: its tables, organizations, contacts, deals, pipeline,
                  activities, timelines and dashboard
  seed.py         sample data, and the reset
  tests/
frontend/src/
  api/            calls to the server
  components/     shared pieces: table, form, dialogs, labels
  lib/            formats, stages, chart arithmetic and movement
  pages/crm/      one folder per section, and shared/ for pieces several use
scripts/          what the npm commands run
e2e/              browser tests
data/             the database file, ignored by git
```

Shared code never depends on sales code, except where the areas are joined together: `app.py`, `seed.py`, `routes.tsx` and the sidebar.

### Data

| Table | Columns |
|---|---|
| `organizations` | id, name, website, industry, notes, created_at, updated_at |
| `contacts` | id, name, email, phone, job_title, organization_id, status, created_at, updated_at |
| `deals` | id, name, organization_id, main_contact_id, stage, lost_from_stage, value, probability, close_date, position, created_at, updated_at |
| `activities` | id, type, contact_id, deal_id, description, from_stage, to_stage, happened_at, follow_up_date, done, created_at, updated_at |

- Deleting an organization blanks `organization_id` on its contacts and deals. Deleting a contact blanks `main_contact_id`. Deleting a contact or deal deletes its activities. The database enforces this, so no code path can miss it.
- SQLite enforces links only when asked, with `PRAGMA foreign_keys=ON` on each connection. It is the single exception to the stack's "no raw SQL" rule.
- The database also enforces that an activity has exactly one of `contact_id` and `deal_id`, and that stages, statuses, types, values and probabilities are valid.
- IDs are never used twice, so an old link can't open a different record.
- `value` and `probability` are whole numbers, so expected revenue is an exact number of cents.
- A stage change is an activity of type `stage_change`, always on a deal. Its text is made from `from_stage` and `to_stage`. Only the server can create one.
- `lost_from_stage` is set when a deal becomes Lost and cleared when it leaves Lost. It feeds the funnel.
- `position` is the card's order in its column. A move renumbers the affected columns.
- Dates are plain dates. Times are stored in UTC and shown in the computer's own time zone. One function on the server decides "today".
- Each action is saved as a whole or not at all, before the server replies. A stage change, its timeline entry and the new card order can't get out of step.
- A new database is built under another name and renamed once it is full, so an interrupted first start can't leave half of one.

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

- `PATCH` sends only the fields that changed. That is how the server tells a close date or probability chosen by the salesperson from one that was already there.
- `place` in a move counts from 0 at the top, after the card has been lifted out of its column. A place past the end means the bottom.
- Invalid data, including a field the server doesn't know, returns 422 with a message for each field. A missing record returns 404. A request from another website returns 403.
- FastAPI's own documentation pages are off, because they load files from the internet.

### Running the app

- `npm run dev` is the one command. If the libraries are missing or out of date it installs them first, which needs the internet. It then starts both halves and prints the address to open, `http://localhost:5173`. The server uses port 8000.
- If Node.js, uv or a free port is missing, it stops and says plainly what to do.
- The database is `data/accountable.db`, created on first start.
- Three environment variables replace the defaults: `ACCOUNTABLE_DATABASE_URL`, `ACCOUNTABLE_API_PORT` and `ACCOUNTABLE_WEB_PORT`. The tests use them to run their own copies, so they never touch the real data.

### Ready for later

None of these are built now.

- **Sign-in and more users**: all requests pass through one place where a sign-in check can be added. Owner columns can be added to the tables.
- **Hosted database**: the database address is a single setting, and SQLAlchemy Core also works with Supabase's Postgres. The app refuses any address that isn't a SQLite file until that work is done.
- **Changes to the tables**: the app creates its tables on first start and can't alter them afterwards. The first change to them should bring in Alembic, so that existing data is kept.
- **Other business areas**: everything specific to sales lives in `backend/crm/` and `frontend/src/pages/crm/`, so new areas such as ERP sit beside them.

## How it is checked

`npm test` runs everything below except the last row.

| Area | Requirements | Main proof |
|---|---|---|
| Getting around, and closed to other computers and websites | R1-R2, R59, R62 | `test_app.py`, `navigation.spec.ts` |
| Saving, restarting and resetting | R3, R49-R53 | `test_seed.py`, `restart.spec.ts` |
| Tables, forms and record pages | R4-R16, R60-R61 | `test_validation.py` and the tests for each record, on the server, on the screens and in the browser |
| Deal rules | R17-R26 | `test_deal_rules.py`, `DealForm.test.tsx` |
| Pipeline | R27-R33 | `test_pipeline.py`, `Board.test.tsx`, `pipeline.spec.ts` |
| Activities and timelines | R34-R39 | `test_activities.py`, `activities.spec.ts` |
| Deleting | R40 | `test_deleting.py`, `DeleteDialog.test.tsx` |
| Dashboard | R41-R48 | `test_dashboard.py`, against a small set of data worked out by hand; `dashboard.spec.ts` |
| Speed | R54 | `test_speed.py`, which times the server |
| Light and dark mode | R63-R65 | `dark-mode.spec.ts` |
| Contrast, names and labels | R56 | `accessibility.spec.ts`, in both modes |
| Clean console, nothing outside contacted | R58-R59 | Checked during every browser test |
| Look, brand and ease of use | R55-R57, Look and feel, Screens | By eye, in a walk-through of every screen in Chrome, in both modes |
