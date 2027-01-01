# Plan: the Accountable MVP

How to build everything in `docs/spec.md`, in order, and how to prove it works. R numbers refer to the spec's requirements. The spec says what the app must do and how it looks; this plan doesn't repeat it, so the builder needs both files open. Where they disagree, the spec wins.

The build is finished when all 11 success criteria in `docs/changes/mvp/intent.md` are met and every item under Proof has been done. Anything the intent lists as "Not in the MVP" stays out.

## Files that change

No application code exists yet, so everything here is new unless marked "changed".

### Project root

- `package.json`, `package-lock.json`: the three commands, with `frontend/` as a workspace.
- `pyproject.toml`, `uv.lock`: Python 3.12, the server's libraries and the pytest settings.
- `playwright.config.ts`: installed Chrome, one test at a time, and the test copy of the app.
- `.gitignore` (changed): add `data/`.

### `scripts/`: what the commands run

The scripts use only what comes with Node.js, because they run before any library is installed.

- `setup.mjs`: checks for Node.js 24 or later and for uv, then installs libraries if they are missing or out of date. All three commands use it.
- `dev.mjs`: runs the setup, checks both ports are free, starts both halves with concurrently, and prints the address once both are answering.
- `test.mjs`: runs all three kinds of test, even if an earlier one fails, and reports failure if any did.

### `backend/`: the server

- `app.py`: creates the app, connects the routes, and turns errors into the spec's 404 and 422 replies.
- `config.py`: database address and ports. Each can be replaced by an environment variable, which is how the tests stay separate.
- `clock.py`: the only place that decides "today" and "now".
- `db.py`: the database connection and first-time creation. It holds no tables of its own; each business area adds its own.
- `fields.py`: general checks any area can use, such as trimmed text, web address and email.
- `seed.py`: the sample data, and the reset.
- `crm/tables.py`: the four tables and their rules.
- `crm/organizations.py`, `crm/contacts.py`, `crm/deals.py`, `crm/activities.py`: the addresses and rules for each record. Each includes its own delete warning.
- `crm/pipeline.py`: stages, moving a card, card order and totals.
- `crm/timeline.py`: timelines and the wording of stage changes.
- `crm/dashboard.py`: every dashboard figure.
- `tests/`: `conftest.py`, plus one file per area listed under Proof.

### The API: how the screens and the server talk

The "API" section of `docs/spec.md` has the full list of addresses and the replies for errors. Each address belongs to one server file:

- `crm/organizations.py`: `/api/organizations`, `/api/organizations/{id}` and its `/delete-impact`.
- `crm/contacts.py`: `/api/contacts`, `/api/contacts/{id}` and its `/delete-impact`.
- `crm/deals.py`: `/api/deals`, `/api/deals/{id}` and its `/delete-impact`.
- `crm/pipeline.py`: `/api/pipeline` and `/api/deals/{id}/move`.
- `crm/timeline.py`: `/api/contacts/{id}/timeline` and `/api/deals/{id}/timeline`.
- `crm/activities.py`: `/api/activities` and `/api/activities/{id}`.
- `crm/dashboard.py`: `/api/dashboard`.

On the screens' side, every request goes through `frontend/src/api/`. No page calls the server directly. The API is built in phase 2, except `/api/dashboard`, which comes first in phase 5. The server tests under Proof check it through these addresses.

### `frontend/`: the screens

- `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`: settings, including passing `/api` requests to the server.
- `src/main.tsx`, `src/routes.tsx`, `src/theme.css`: start-up, page addresses, and the brand's colors, fonts and corner sizes as named values.
- `src/api/`: `client.ts` (requests and errors), `types.ts` (the shape of each record) and one file of loading and saving functions per area.
- `src/lib/`: `format.ts` (money, dates), `stages.ts` (names, order, colors, usual probabilities), `pipeline.ts` (moving a card and totals) and `charts.ts` (funnel shape).
- `src/components/`: `Sidebar`, `Page`, `DataTable`, `FormDialog`, `Field`, `RecordPicker`, `DeleteDialog`, `Label`, `Toast`, `Timeline`, `ActivityForm`, `EmptyState`.
- `src/pages/crm/dashboard/`: the page, headline figures, revenue chart, deals won chart, open pipeline, funnel, follow-ups and recent activity.
- `src/pages/crm/organizations/`, `contacts/`, `deals/`: each has a table page, a record page and a form.
- `src/pages/crm/pipeline/`: the board, a column and a card.
- Unit tests sit beside the code they check, named `*.test.ts` or `*.test.tsx`.

### `e2e/`: browser tests

- `fixtures.ts`: shared checks that apply to every test.
- One file per area, listed under Proof.

### Room for ERP

A later business area sits beside the sales one: `backend/erp/` beside `backend/crm/`, and `frontend/src/pages/erp/` beside `pages/crm/`. To keep that possible:

- Shared code (`db.py`, `fields.py`, `clock.py`, `src/components/`, `src/api/client.ts`) never depends on sales code. `app.py`, `seed.py`, `src/routes.tsx` and the sidebar are where the areas are joined together.
- Organizations and contacts stay in `crm/` for now. ERP will need them too, and its own plan can decide whether they move somewhere shared.
- No empty ERP folders or unused code are added.

### Documents

- `docs/spec.md` (already changed): its code layout now matches this plan.
- `docs/STATUS.md` (changed): what is done, and how to run, test and reset the app. Updated at the end of each phase.
- Left alone: `README.md`, `docs/changes/mvp/intent.md`, `docs/mockups/`, `course/`, `community_contributions/`. Mockup code is not copied into the app.

## Order of work

Six phases. Each ends with `npm test` passing, `docs/STATUS.md` updated, and a stop so Brett can look and commit. Tests are written in the same phase as the code they check. Where a browser test also needs a later section, such as a follow-up showing on the dashboard, that part is added when the section is built.

### Phase 1: Foundation

Goal: both halves start with one command and every kind of test runs. (R1-R2, R57-R59)

1. Create the root settings and install the libraries. Current versions, checked on 1 January 2027, have no clashes in their published requirements:
   - Screens: React 19.3, Vite 8.4, TypeScript 7.1, React Router 8.5, TanStack Query 5.109, TanStack Table 9.3, Recharts 3.11, dnd-kit core 6.3 and sortable 10.0, Tailwind CSS 4.3, Radix UI 1.10, Lucide 1.98.
   - Server: FastAPI 0.170, SQLAlchemy 2.1, Pydantic 2.14, Uvicorn 0.58.
   - Tests: Vitest 5.1, Playwright Test 1.66, pytest 9.2, httpx 0.29, Testing Library, jsdom.
   - Two additions to the spec's list: cmdk 1.1, for searching inside a picker, which Radix UI doesn't offer; and axe 4.14, which checks accessibility in the browser tests.
2. Write `setup.mjs`. It remembers a fingerprint of `package-lock.json`, so libraries are installed again only when that file changes. `uv sync --locked` does the same job for Python, and fetches Python 3.12 if needed.
3. Write `dev.mjs`. The server uses port 8000 and the screens 5173, both open only to this computer. If a port is taken, stop and say which. Ctrl+C must stop both halves on Windows too.
4. Create the server with its error handling. Turn off FastAPI's built-in documentation pages, which load files from the internet. Refuse requests addressed to any other host name, and don't allow other websites to call it.
5. Build the sidebar, five empty pages, the "not found" page, the theme and the three bundled fonts.
6. Write `test.mjs` with one small test of each kind. The browser tests start their own copy of the app, on ports 8001 and 5174, with a database in a temporary folder.

Done when: the five sections open in Chrome in the right fonts and colors, with no console messages and no internet requests. Running `npm run dev` a second time with the internet off also works.

### Phase 2: Data and rules

Goal: the server handles every record and rule before any screen depends on it. Only the dashboard's figures wait until phase 5. (R3, R12-R13, R17-R26, R33-R40, R49-R53)

1. Create the four tables in `crm/tables.py`. The database itself enforces links, blanking and deleting of linked records, valid stages, statuses, types and probabilities, and exactly one owner per activity. IDs are never reused, so an old link can't open a different record.
2. Write each action so that it is fully saved before the server replies. Don't leave the final save to a step that runs after the reply, or the screen could claim a save that then fails.
3. Add organizations, contacts and deals: list, view, add, edit, delete and delete warning.
4. Put the deal rules in one function that both the form and the board use. It takes the current deal and the requested changes, and returns the new probability, close date, `lost_from_stage` and any timeline entry.
   - Editing other fields, or sending the same stage again, is not a stage change.
   - Won to Lost sets the close date to today again and records Won as the stage it was lost from.
   - Lost to Won clears `lost_from_stage`.
5. Add `POST /api/deals/{id}/move` with a stage and a place, counted from 0 at the top after the card is lifted out. Places past the end mean the bottom. It renumbers both columns and returns the whole pipeline.
6. Add activities and timelines. Times are stored in UTC and always sent marked as UTC.
7. Work out money exactly. Value times a whole-number percentage gives whole cents, so expected revenue is added up and sent as cents. Only the screen rounds.
8. Write the sample data to R50-R52. Use a fixed random seed, so the same day always gives the same data, and hand-written names and notes, so it reads like a real company.
9. Create a new database under a temporary name, fill it, then rename it. An interrupted first start can't leave a half-filled file. The reset works differently: it replaces all rows in one step, so the app can stay open.

Done when: the server tests pass, and `npm run seed` works both with the app running and with it stopped.

### Phase 3: Tables, forms and record pages

Goal: everyday record keeping works from start to finish. (R4-R16, R34-R40, R55)

1. Build organizations completely first: table, form, page and delete warning. This settles the shared pieces. Take a screenshot and check it against the brand before reusing them.
2. Build contacts, adding the status filter and the organization picker.
3. Build deals. When the stage changes in the form, show the new probability and close date straight away. Send those two fields only if the salesperson changed them by hand.
4. Keep the search, filter and sorting in the page's address, so Back returns to the same view.
5. Show errors beside their fields. If a save fails, keep the form open with what was typed. Ask before closing a form with unsaved changes.
6. Add the activity form and timeline to contact and deal pages, with edit, delete and mark done.
7. After any save, reload everything it could affect, including the dashboard and the board.

Done when: each record can be added, found, sorted, edited and deleted in Chrome, and logging a call takes three steps.

### Phase 4: Pipeline

Goal: the board from `mockup-chosen-pipeline.png`, working with real data. (R27-R33)

1. Build the board, columns and cards without dragging, and match them to the mockup.
2. Before adding more, try dragging with 2,000 deals. If it is slow, fix that now: redraw only the cards that change, and skip drawing those out of view.
3. Add dragging with the mouse. Each whole column accepts a card, including its empty space. A press counts as a drag only after 6 pixels of movement, so a click still opens the deal.
4. Add the keyboard: Space picks up and drops, arrows move within and between columns, Escape cancels and Enter opens the deal. Announce each move to screen readers.
5. Update the card and totals on the drop, then save. Save quick moves one after another, and take the server's figures only when none are waiting. Don't reload the board while a card is being dragged.
6. If a save fails, put the card and figures back and explain.
7. Add deals from a column, arriving at the top of it.

Done when: a card dropped anywhere is still there after a refresh, and every total is right.

### Phase 5: Dashboard

Goal: the dashboard from `mockup-chosen-dashboard.png`, with figures that match the data. (R41-R48)

1. Write the figures on the server and prove them with the worked example under Proof, before drawing anything.
2. Build the layout, headline figures, follow-ups and recent activity.
3. Build the revenue chart. Recharts' "monotone" curve passes through every month without overshooting. Draw the same curve twice and show one part of each, solid then dotted, so the join at the current month is smooth.
4. Build the deals won bars, linked to the revenue chart so pointing at a month highlights both.
5. Build the open pipeline bars, then the funnel, which is drawn for the app.
6. Add the movement: rising on opening, gliding when figures change, and still when reduced motion is on.
7. Add arrow keys and the text version of each chart.
8. Compare with the mockup's screenshots side by side, including the one with a month pointed at, and adjust until they match.

Done when: the figures match the worked example, and the screenshots match the mockup.

### Phase 6: Finish

Goal: ready to demo. (R54-R58 and all 11 success criteria)

1. Load 2,000 records of each kind into a test copy and time every page and save in Chrome, as the server tests time only the server. If a table is over half a second, draw only the rows in view, using TanStack Virtual.
2. Go through the whole app with the keyboard only.
3. Read every label, message and empty area against the brand's tone.
4. Copy the project to an empty folder and start it by following only `docs/STATUS.md`.
5. Do the walk-through described under Proof, and fix what it finds.
6. Review all the code against the spec, including whether sign-in and a hosted database could be added as the spec describes.

Done when: everything under Proof is complete, and Brett has done his own walk-through.

## Risks

### What is most likely to go wrong

- **Dragging cards (phase 4) is the riskiest step.** Empty and long columns, quick repeated moves, failed saves and the keyboard all have to work together. The server's rules are finished and tested first, so any fault in phase 4 is in the board itself.
- **New library versions.** Their published requirements agree, but they haven't been run together here. TypeScript 7 and TanStack Table 9 are the ones to watch, because many examples online are for older versions. Use each library's current documentation. If one causes trouble in phase 1, go back one major version and note it in `docs/STATUS.md`.
- **The charts fall short of the mockup.** Brett has approved a specific look. If Recharts can't match a detail, draw that piece for the app instead of settling for less.
- **Speed with 2,000 deals.** The board is more likely to struggle than the tables, so it is tried early in phase 4.
- **Dates.** "Late", "this month" and "today" can be wrong at month ends, in leap years or across time zones. One function decides today's date, and the tests set it to awkward days.
- **Two sets of pipeline totals.** The screen and the server both work them out. Both are tested with the same examples, and the server's figures win.
- **Mac and Linux.** The build is tested only on this Windows computer. The scripts avoid anything specific to Windows, but the other two are unproven until someone tries them.

### What this could break

- **Existing project files**: very little, as only `.gitignore` and `docs/STATUS.md` are changed.
- **Brett's data in the app**: `npm run seed` wipes it, as designed. Tests use their own database and ports, and a test checks that the real file is unchanged.
- **Other programs on ports 8000 or 5173**: the app stops and explains. It never closes another program.

### What was decided against

- **Building screens first with made-up data.** It looks quicker, but the rules are the hard part and the screens would need reworking.
- **Splitting tables into numbered pages.** The spec asks for one searchable list, and 2,000 rows is manageable.
- **A forms library.** There are four short forms, and the server already checks every field.
- **Generating the screen's record types from the server.** It adds a build step for four kinds of record. Worth another look when ERP arrives.
- **dnd-kit's newer rewrite.** The established version has wider use and more examples.
- **Alembic, sign-in and hosting.** The spec leaves these for later.

## Proof

`npm test` runs all the unit and end-to-end tests. None may be skipped. A test that fails now and then is a fault to fix, not to run again.

### Unit tests: server (pytest)

Each test gets a new, empty database and can set today's date.

- `test_validation.py`: every field's limits, just inside and just outside; required fields; trimmed spaces; `https://` added; other kinds of web address refused; a message for each wrong field. (R12-R13)
- `test_organizations.py`, `test_contacts.py`, `test_deals.py`: add, list, view, edit and delete; counts and open value; linked records; only the sent fields change; 404 for a missing record; a deal's organization can't be removed unless it is already blank. (R3, R15, R26)
- `test_deal_rules.py`: (R17-R25)
  - Every move between the six stages, checking probability, close date, `lost_from_stage` and the timeline entry.
  - A probability set by hand is kept, then replaced at the next stage change.
  - Won stays at 100% and Lost at 0%.
  - A deal created as Won or Lost gets the right probability and close date, with no timeline entry.
  - A closed deal can't have a blank or future close date.
  - Reopening clears the date, unless a new one is sent.
  - A deal due yesterday is late; one due today isn't; a closed one never is.
- `test_pipeline.py`: a move to the top, middle and bottom, to an empty column, and within a column; no timeline entry for a change of order; new deals at the top; column and board totals; a failure halfway changes nothing. (R28-R33)
- `test_activities.py`: newest first, with ties; exactly one owner; a deal's entries on its main contact's timeline, moving when that contact changes; no future times; done needs a follow-up date; stage entries can't be added, edited or deleted. (R34-R39)
- `test_deleting.py`: what goes and what stays for each kind of record, and that each warning's numbers match what then happens. (R40)
- `test_dashboard.py`: the worked example below; no data at all; months with no sales; follow-ups in order; the 10 latest entries. (R41-R48)
- `test_seed.py`: amounts, `example.com` addresses, sales in all 12 months, 4 to 6 late deals, and sensible stage histories. Repeated for the 1st of a month, 31 December, 29 February and an ordinary day. An emptied database stays empty. A reset restores everything. (R49-R53)
- `test_speed.py`: each list, the pipeline, the dashboard and a move within half a second, with 2,000 of each record. (R54)

**Worked example for the dashboard.** Today is 15 March 2026, so the 12 months run from April 2025 to March 2026.

- Open deals:
  - New, $10,000 at 10%
  - Qualified, $20,000 at 25%
  - Proposal, $30,000 at 50%
  - Negotiation, $40,000 at 80% set by hand, due 14 March 2026
- Won deals:
  - $50,000 on 1 March 2026
  - $15,000 on 28 February 2026
  - $25,000 on 1 April 2025
  - $99,000 on 31 March 2025, which is too old to count
- Lost deals:
  - $12,000 from Proposal, on 10 January 2026
  - $8,000 created as Lost, on 5 February 2026
  - $5,000 moved from Won, on 2 March 2026
  - $70,000 from Negotiation, on 31 March 2025, which is too old to count

Expected answers:

- Revenue won is $50,000 this month and $15,000 last month, with 1 deal won in each.
- Revenue over the 12 months is $90,000 from 3 deals, with 9 months at zero.
- The open pipeline is $100,000 across 4 deals, 1 of them late.
- Expected revenue is $53,000: $1,000 + $5,000 + $15,000 + $32,000.
- The funnel is New $215,000, Qualified $197,000, Proposal $177,000, Negotiation $135,000 and Won $90,000.

### Unit tests: screens (Vitest)

- `format.test.ts`: full and short money, dates, "Today", "Tomorrow" and "3 days overdue"; blanks stay blank. (R5)
- `pipeline.test.ts`: the same moves and totals as the server's tests. (R29-R30, R33)
- `charts.test.ts`: funnel shares and shape, including all zeros and a single deal. (R45)
- `DataTable.test.tsx`: search in every text column, ignoring case; sorting both ways; blanks last; stages in pipeline order; counts; nothing found. (R6-R9)
- `FormDialog.test.tsx`: messages beside fields; typing kept after a failed save; a question before losing changes; only changed fields sent. (R4, R13)
- `DealForm.test.tsx`: probability and close date follow the stage; starting values from a column, organization or contact. (R16, R19-R22)
- `RecordPicker.test.tsx`: search finds the right record; records with the same name show their organization or website; a deal's contact picker lists those at the chosen organization first. (R14)
- `DeleteDialog.test.tsx`: Cancel is selected first; one or many is worded correctly; the extra line for a won deal. (R40)
- `Timeline.test.tsx`: stage entries have no Edit or Delete; deal entries name and link to their deal. (R36-R38)
- `Board.test.tsx`: a failed save puts the card and figures back; two quick moves end in the right place. (R30)

### End-to-end tests (Playwright Test in Chrome)

Each file starts from fresh sample data. Every test also fails on a console error or warning, or on a request to anywhere but this computer. The only exceptions are tests that cause an error on purpose, and each names the one it expects. (R58-R59)

- `navigation.spec.ts`: opens on the dashboard; sample data in all five sections; refresh, back and forward; the "not found" page. (R1-R2)
- `organizations.spec.ts`, `contacts.spec.ts`, `deals.spec.ts`: add, search, sort, edit and delete, each checked again after a refresh; linked records open; the status filter works with search; late deals are labelled. (R6-R16, R40)
- `activities.spec.ts`: log a call in three steps; see a deal's call on its main contact's page; add a follow-up, find it on the dashboard and mark it done. (R34-R39, R46, R55)
- `pipeline.spec.ts`: drag to another column, an empty column and a new place in the same column, then refresh; totals before and after; the new probability in the Deals table; move a card by keyboard; add a deal in a column; a failed save. (R27-R33)
- `dashboard.spec.ts`: figures equal those from the data; dragging a deal to Won raises revenue by its value; pointing at a month and a stage; arrow keys; reduced motion. (R41-R48)
- `accessibility.spec.ts`: axe finds no problems with contrast, names or labels on any page or dialog. (R56)
- `restart.spec.ts`: starts its own copy, makes changes, stops it, starts it again and finds them; the reset brings the sample data back; `data/accountable.db` is unchanged throughout. (R3, R49, R53)

### Checked by hand

Passing tests are necessary but not enough.

- **Screenshots**: every screen and dialog at 1280 and 1440 pixels wide, looked at one by one against the brand skill, and against the chosen mockup for the dashboard and pipeline. A narrower window scrolls without breaking. (R57)
- **Walk-through in Chrome, as a salesperson**: add an organization, a contact and a deal; log a call with a follow-up; move the deal through to Won; check the dashboard; mark the follow-up done; edit and delete one of each record; restart; reset. The console stays clean.
- **Timing**: logging a call and adding a deal each take only a few seconds.
- **Fresh copy**: started from an empty folder using only `docs/STATUS.md`.
- **Brett's walk-through**: the final sign-off on whether it is good enough to demo.
