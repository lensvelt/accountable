# Spec: the Accountable MVP

What the MVP must do and how it is designed. It builds on `docs/intent.md` and `docs/TECH_STACK.md`.

## Concerns

None are open. Brett agreed the answers to 1 to 8 on 1 January 2027, and the rest of this spec follows them. The section each one affects is named beside it.

### Decisions agreed

1. **Reopening a closed deal.** The intent doesn't say what happens when a card is dragged out of Won or Lost, back to an open stage. Keeping the old close date would make the deal look late from the next day. *Agreed: clear the close date, so the salesperson sets a new one.* (Deal rules)
2. **Deleting a won deal changes past figures.** The intent protects past figures when an organization or contact is deleted, but is silent on deals. Once a won deal is gone, its revenue has to leave the dashboard too. *Agreed: allow it, and say so in the warning.* (Deleting)
3. **What the sales funnel counts.** "How much value reaches each stage" can be read several ways, and a lost deal still reached some stages. *Agreed: count every open deal, plus deals closed in the 12 months the charts show. An open deal counts up to its current stage, a won deal counts at every stage, and a lost deal counts up to the stage it was lost from.* (Dashboard)
4. **Stage-change entries.** They are history the app writes itself. *Agreed: they can't be edited or deleted by hand, they go when their deal is deleted, and they also show in the main contact's timeline.* (Activities and timelines)
5. **Whole dollars or cents.** *Agreed: deal values are whole US dollars, which suits sales estimates and keeps the screens clean.* Invoices can hold cents when ERP arrives. (Deal rules)

### Brand points agreed

6. **Two brand pairings are hard to read at small sizes.** White on Cerulean has a contrast of 3.96 to 1 and white on Raspberry 3.62 to 1. The usual accessibility minimum for normal text is 4.5 to 1. *Agreed: use darker versions of both behind or as small text, and keep the exact brand colors for larger shapes.* (Color)
7. **Six stages, five brand colors.** Raspberry would be fifth in line, but it is also the alert color, so Won would look like a problem. *Agreed: the four open stages take Sea Green, Marigold, Coral and Cerulean in the brand's order, Won is Midnight, Lost is a muted gray, and Raspberry is kept for late and overdue.* (Color)
8. **Google Fonts and working offline.** Loading fonts from Google needs the internet, which the intent rules out. *Agreed: package the same three fonts with the app.* (Type)

### Risks to know about

9. **The first start needs the internet.** Node.js and uv must be installed by hand, and the first `npm run dev` downloads the app's libraries. After that, no connection is needed. (Running the app)
10. **Sample data ages.** Dates are set relative to the day it is created, so after a few weeks more deals will look late and recent months will look empty. Run `npm run seed` before a demo. It wipes any changes made since. (Sample data)
11. **SQLite needs one setting switched on** for links between records to be enforced: `PRAGMA foreign_keys=ON`, sent on each connection. SQLAlchemy Core has no other way to send it, so it is the single exception to the "no raw SQL" rule. (Data)

---

# Part 1: Requirements

"Today" always means the current date on the computer running Accountable. IDs such as R12 are for the plan and the tests to refer to.

## All sections

- **R1** Five sections, always reachable from the sidebar: Dashboard, Organizations, Contacts, Deals, Pipeline. The app opens on the Dashboard.
- **R2** Every page, including each record's page, has its own web address. Refresh, back and forward work as expected.
- **R3** Every change is saved to the database as it is made, and survives a refresh and a restart.
- **R4** If a save fails, the screen says so in plain words, keeps what was typed and never shows an unsaved change as saved.
- **R5** Unknown values are shown as blank. The app never fills in a placeholder or a guess.

## Tables: Organizations, Contacts and Deals

- **R6** A search box filters rows as you type, ignoring upper and lower case. It looks in every text column shown.
- **R7** Clicking a column heading sorts by it; clicking again reverses the order. An arrow shows the direction. Blanks always sort last. Stages sort in pipeline order, not alphabetically.
- **R8** An Add button opens the form for a new record. Each row has Edit and Delete. Clicking the record's name opens its page.
- **R9** A count shows how many records are listed, such as "12 of 60 contacts". If nothing matches, the table says so and offers to clear the search and filter.

| Table | Columns | First sorted by |
|---|---|---|
| Organizations | Name, Industry, Website, Contacts (count), Open deals (count), Open value | Name |
| Contacts | Name, Organization, Job title, Email, Phone, Status | Name |
| Deals | Name, Organization, Main contact, Stage, Value, Probability, Close date | Close date, soonest first |

- **R10** Contacts has a status filter: All, Lead, Qualified, Customer. It works together with the search.
- **R11** Late deals stand out in the Deals table with a "Late" label as well as color.

## Records and forms

| Record | Field | Required | Rules |
|---|---|---|---|
| Organization | Name | Yes | Up to 200 characters |
| | Website | | A web address; `https://` is added if left off; only `http` and `https` are accepted |
| | Industry | | Free text, suggesting industries already in use |
| | Notes | | Up to 5,000 characters |
| Contact | Name | Yes | Up to 200 characters |
| | Email | | Must look like an email address |
| | Phone | | Free text, up to 50 characters |
| | Job title | | Up to 200 characters |
| | Organization | | Chosen from the list |
| | Status | Yes | Lead, Qualified or Customer; starts as Lead |
| Deal | Name | Yes | Up to 200 characters |
| | Organization | Yes | Chosen from the list |
| | Value | Yes | Whole US dollars, from 0 to 999,999,999 |
| | Main contact | | Any contact; those at the chosen organization are listed first |
| | Stage | Yes | Starts as New, or the column it was added from |
| | Probability | Yes | 0 to 100%; starts at the stage's usual figure |
| | Close date | When closed | Expected date while open, actual date once won or lost |
| Activity | Type | Yes | Note, Call or Email; starts as Note |
| | Description | Yes | Up to 5,000 characters |
| | When it happened | Yes | Starts as now; can't be in the future |
| | Follow-up date | | Any date |
| | Done | | Only applies when there is a follow-up date |

- **R12** Spaces at either end of text are removed. Text that is only spaces counts as blank.
- **R13** Errors appear beside the field they are about, and say how to fix it. The server makes the same checks as the form.
- **R14** Names don't have to be unique. Where records with the same name could be confused, lists also show the organization or website.
- **R15** An organization's page shows its details, contacts and deals. A contact's page shows its details, organization, deals and timeline. A deal's page shows its details, organization, main contact and timeline. Linked records are clickable, and each page has Edit and Delete.
- **R16** Adding a contact or deal from an organization's page fills in that organization. Adding a deal from a contact's page fills in the contact and their organization.

## Deal rules

- **R17** Stages and their usual probabilities:

| New | Qualified | Proposal | Negotiation | Won | Lost |
|---|---|---|---|---|---|
| 10% | 25% | 50% | 75% | 100% | 0% |

- **R18** New, Qualified, Proposal and Negotiation are the open stages. Won and Lost are closed.
- **R19** When a deal changes stage, by dragging or through the form, its probability becomes the new stage's usual figure. In the form, the salesperson can then change it before saving.
- **R20** A probability set by hand is kept until the stage next changes. Won is always 100% and Lost always 0%.
- **R21** Moving to Won or Lost sets the close date to today. It can be edited afterwards, but while the deal is closed it can't be blank or in the future. In the form, a date chosen along with the new stage is used instead of today.
- **R22** Moving from Won or Lost to an open stage clears the close date, unless a new one is chosen in the same form.
- **R23** A deal created directly as Won or Lost follows R20 and R21. Creating a deal doesn't write a stage-change entry.
- **R24** A deal is late when it is open and its close date is before today. A deal due today isn't late.
- **R25** Expected revenue is value times probability, added up over the open deals. Totals are worked out exactly and rounded to the nearest dollar only when shown.
- **R26** A deal whose organization was deleted can still be edited and moved with its organization blank. Otherwise, a deal's organization can be changed but not removed.

## Pipeline

- **R27** Six columns in stage order, with one card per deal. A card shows the deal's name, organization, value, probability and close date, and a "Late" label if it is late. Clicking a card opens the deal.
- **R28** A card can be dropped anywhere in any column, including an empty one, and stays there after a refresh.
- **R29** Each column shows its number of deals, total value and expected revenue. The board shows the total value and expected revenue of open deals only. For the Won and Lost columns, expected revenue uses their 100% and 0%.
- **R30** All these figures change as soon as the card is dropped. If the save then fails, the card and figures go back and a message explains.
- **R31** Each column has an Add deal button, which opens the form at that stage. New deals go to the top of their column. So do deals whose stage is changed through the form.
- **R32** Cards can also be moved with the keyboard.
- **R33** Moving within a column changes only the order: no stage-change entry, and no change to probability or close date.

## Activities and timelines

- **R34** An activity belongs to exactly one contact or one deal. It is logged from that record's page, where the form is ready to type in without opening anything else.
- **R35** Timelines run newest first, by when each thing happened. Entries from the same moment show the latest added first.
- **R36** A deal's timeline shows its activities and stage changes. A contact's timeline shows their own activities plus those of every deal where they are currently the main contact, each naming and linking to its deal. If the main contact changes, the deal's entries move to the new contact's timeline.
- **R37** Activities can be edited and deleted from any timeline they appear in. Deleting asks first.
- **R38** Each change of stage adds an entry such as "Moved from Proposal to Negotiation". These entries can't be edited or deleted by hand.
- **R39** A follow-up is an activity with a follow-up date that isn't marked done. It is overdue if its date is before today, and otherwise upcoming. It can be marked done, or not done, from the timeline. Removing the follow-up date also clears the done mark.

## Deleting

- **R40** Deleting always asks first. The message names the record and gives the actual numbers affected. The safe choice, Cancel, is selected by default.

| Deleting | What happens | Example message |
|---|---|---|
| Organization | Its contacts and deals stay, with organization blank | "Delete Northwind Supply? Its 4 contacts and 3 deals will be kept, with no organization." |
| Contact | Their deals stay, with main contact blank. Activities logged on the contact go; those logged on deals stay | "Delete Dana Reyes? Their 2 deals will be kept, with no main contact. 5 activities logged on this contact will be deleted, including 1 open follow-up." |
| Deal | Its activities and stage changes go | "Delete Warehouse refit? Its 6 activities will be deleted, including 2 open follow-ups, along with its stage history." |
| Won deal | As above, and the dashboard's past figures drop | Adds: "The $48,000 won in March 2026 will no longer count on the dashboard." |
| Activity | Only that activity goes, with any follow-up | "Delete this call? Its follow-up will be deleted too." |

## Dashboard

"The last 12 months" means this calendar month and the 11 before it. A month with no sales shows as zero. Won deals count in the month of their close date.

- **R41** Headline figures: revenue won this month, deals won this month, open pipeline value, and expected revenue. The first two also show last month's figure for comparison.
- **R42** Line chart: revenue won in each of the last 12 months.
- **R43** Bar chart: number of deals won in each of the last 12 months.
- **R44** Open pipeline: for each open stage, the number of deals, total value and expected revenue.
- **R45** Sales funnel: the value reaching New, Qualified, Proposal, Negotiation and Won. It includes all open deals, and deals closed in the last 12 months. An open deal counts up to its current stage. A won deal counts at every stage. A lost deal counts up to the stage it was lost from: one moved from Won to Lost counts up to Negotiation, and one created as Lost counts at New only.
- **R46** Follow-ups: every one not yet done, with overdue ones first, then upcoming, each by date. Each shows its description, its contact or deal and its date, and can be marked done there and then.
- **R47** Recent activity: the 10 latest activities and stage changes, each linking to its contact or deal.
- **R48** All figures match the database each time the dashboard is opened, and update when a follow-up is marked done.

## Sample data

- **R49** Created only when the database is new. If someone deletes every record, the app stays empty after a restart.
- **R50** About 24 organizations across at least 8 industries, 60 contacts at every status, 70 deals at every stage and 150 activities. All are invented, with email addresses and websites on the reserved `example.com` domain.
- **R51** Dates are relative to today: deals won in each of the last 12 months, including this one even on the 1st; some lost deals; open deals closing over the next 3 months; 4 to 6 late deals; and follow-ups both overdue and due within a week.
- **R52** Deals' stage histories make sense: a deal in Negotiation has the entries that took it there.
- **R53** `npm run seed` replaces everything with fresh sample data, whether or not the app is running, and says when it has finished.

## Quality

- **R54** Pages and saves respond within half a second on an ordinary laptop, with up to 2,000 records of each kind.
- **R55** Logging a call from a contact's page takes three steps: choose Call, type, save. Adding a deal needs only a name, an organization and a value.
- **R56** Every action can be done with the keyboard, focus is always visible, and normal text has a contrast of at least 4.5 to 1. Color is never the only signal.
- **R57** Designed for windows 1280 pixels wide and up. Narrower windows scroll rather than break.
- **R58** No errors or warnings in the browser's console.
- **R59** Nothing outside the computer is contacted while the app is in use.

Out of scope: everything listed as "Not in the MVP" in the intent.

---

# Part 2: Design

## Look and feel

The brand skill is the authority. This section applies it to the MVP.

### Color

| Use | Color |
|---|---|
| Page background | `#F0F4F5` |
| Panels, cards, dialogs | White |
| Main text | Midnight `#073B4C` |
| Secondary text | `#4A6672` |
| Main button, active menu item | Sea Green `#06D6A0` with Midnight text |
| Sidebar | Midnight with Sea Mist `#CDD8DB` text |
| Input outlines | `#6B8591` |
| Links, focus ring | Deep Cerulean `#0C6A8A` |
| Delete button, error text | Deep Raspberry `#C2224B` |

Small labels use a pale tint with darker text of the same color. Every pairing below passes 4.5 to 1.

| Name | Shape color | Label text | Label background | Used for |
|---|---|---|---|---|
| Sea Green | `#06D6A0` | `#04775A` | `#DDF8F0` | New; Customer |
| Marigold | `#FFC145` | `#855300` | `#FFF3DA` | Qualified stage; Qualified status |
| Coral | `#F78C6B` | `#A63F1C` | `#FEEDE7` | Proposal |
| Cerulean | `#118AB2` | `#0C6A8A` | `#DFF0F6` | Negotiation; Lead |
| Midnight | `#073B4C` | White | `#073B4C` | Won, with a tick |
| Gray | `#6B8591` | `#4A6672` | `#E3EAEC` | Lost |
| Raspberry | `#EF476F` | `#C2224B` | `#FDE8ED` | Late and overdue only |

Stage and status labels always carry their name.

### Type

- **Instrument Sans** for headings, labels and body text. Body text is 15px, page titles 28px.
- **JetBrains Mono** for money, percentages, counts and dates. Numbers in tables line up on the right.
- **Instrument Serif** in one place only: the summary line at the top of the dashboard.

All three are bundled with the app.

### Surfaces and movement

- Panels have 16px rounded corners and no outline, with a very soft shadow. Cards and inputs have 10px corners.
- No border on one edge of a panel, no line across the top of a page, and no gradient fills, with one exception: the area under the revenue line.
- Movement is brief (about 150 to 200 milliseconds) and only where it helps: a card lifting, a dialog opening. Charts are the exception: they take about a second to rise into place when the dashboard opens, and to glide from old figures to new ones when the data changes. It is switched off for people whose computer asks for reduced motion.

### Words and formats

- Plain business English, short labels, no exclamation marks. US spelling in the app, to match "Organizations" and US dollars.
- Buttons say what they do: "Add deal", "Save contact", "Delete organization".
- Money: `$48,000`. Where space is short, such as chart axes: `$48K`, `$1.2M`. The full figure is shown on hover.
- Dates: `Mar 14, 2026`. Follow-ups may say "Today", "Tomorrow" or "3 days overdue".
- Empty areas say what belongs there and offer the next step, such as "No deals in Proposal" with Add deal.

## Screens

### Chosen mockups

Brett chose the dashboard from mockup 1 and the pipeline from mockup 2, out of the three in `docs/mockups/`. They are combined in `docs/mockups/mockup-chosen.html`. Build these two screens to match its screenshots:

- Dashboard: `docs/mockups/mockup-chosen-dashboard.png`, and `mockup-chosen-dashboard-hover.png` with a month pointed at. Brett asked for its charts to be more refined and dynamic than mockup 1's, so they have been redrawn.
- Pipeline: `docs/mockups/mockup-chosen-pipeline.png`

What this brings: a balanced dashboard, with the headline figures first and follow-ups near the top right; and a board where each stage's color and totals stand out.

The HTML file shows the exact sizes and spacing, but it is not application code. Where the mockup and this spec differ, this spec wins. The other screens take their style from these two.

### Frame

A fixed 208px sidebar on the left holds the name "Accountable" and the five sections, each with an icon and label. The page title sits at the top of the content area, with the page's main button on the right.

### Dashboard

```
+----------+-----------------------------------------------------------+
| Account- | Dashboard                                                 |
| able     | 3 follow-ups are overdue and 5 deals are late.            |
|          | [Revenue won] [Deals won] [Open pipeline] [Expected rev.] |
| Dashboard|                                                           |
| Organiz. | [ Revenue won by month          ] [ Follow-ups           ]|
| Contacts | [ line chart                    ] [ overdue, then        ]|
| Deals    |                                   [ upcoming             ]|
| Pipeline | [ Deals won by  ] [ Open        ] [                      ]|
|          | [ month (bars)  ] [ pipeline    ]                         |
|          |                                   [ Recent activity      ]|
|          | [ Sales funnel                  ] [                      ]|
+----------+-----------------------------------------------------------+
```

- Four white panels across the top hold the headline figures, each with a short line of context below it: last month's figure, the number of open deals, or "Value times probability". Each also has a small live graphic: a trend line, mini bars, the open stages as a split bar, and a ring showing expected revenue as a share of the open pipeline.
- Below them, the charts take the wider left side. Follow-ups and Recent activity share a 372px column on the right, which ends level with the charts.
- The summary line is built from real figures. With nothing outstanding it says "No overdue follow-ups and no late deals."
- **Revenue won**: the centerpiece. A smooth deep Sea Green curve (`#04775A`) over a Sea Green area that fades towards the bottom. The curve passes through every month's exact figure and never goes beyond the months on either side. The current month is dotted, because it isn't finished. A faint dotted line marks the average of the 11 finished months. Plain Sea Green is too faint for a thin line on white.
- **Deals won**: rounded Sea Green bars on pale tracks, with the count inside each. The current month is lighter.
- **Open pipeline**: one horizontal bar per open stage, in its stage color. The full bar is total value and the solid part is expected revenue, with both figures written beside it.
- **Sales funnel**: one flowing shape that narrows from New on the left to Won on the right, in stage colors. Negotiation uses deep Cerulean so its white figures are readable. Each stage shows its name, its value, its share of the value at New, and the share that moved on to the next stage. Won shows the number of deals instead of a share moved on.
- Pointing at a month highlights it in both the revenue and deals won charts, and a small card shows the month, revenue, number of deals and the change from the month before. Pointing at a stage in the funnel or the open pipeline fades the others and shows its exact figures.
- The revenue chart can be read with the left and right arrow keys. Each chart also has a text version for screen readers.
- The Follow-ups and Recent activity panels each scroll inside themselves when the list is long.

### Tables

Search on the left, the status filter beside it on Contacts, and Add on the right. Rows sit in one white panel, with headings that stay in view while scrolling. Edit and Delete are icon buttons with names for screen readers and on hover. They are always visible, not only on hover.

### Record pages

Two columns. The narrower left column has details and linked records. The wider right column has the activity form, with the timeline below it. An organization has no timeline, so its contacts and deals take the right column. Each timeline entry has an icon for its type. Stage changes are smaller and quieter than activities.

### Pipeline

- Open value and expected revenue sit under the page title, with Add deal on the right.
- Six equal columns fill the width, at least 160px each. Each column's cards scroll on their own, while its heading and Add deal button stay in view.
- A column's heading is a solid block in its stage color, with the stage name, number of deals, total value (largest) and expected revenue. New, Qualified and Proposal have Midnight text. Negotiation uses deep Cerulean `#0C6A8A`, Won uses Midnight and Lost uses dark gray `#4A6672`, all with white text, so the small figures stay readable.
- Each column's Add deal button is directly under its heading, where the new card will appear.
- Cards are white, straight on the page background. Each has the deal's name and organization, then its value and close date. A ring at the top right fills to show the probability, with the percentage written inside it. The "Late" label sits beside the value.
- While a card is dragged, a marker shows where it will land.

### Forms and dialogs

Add and Edit open in a dialog over the current page, with the first field selected. Enter saves (except in multi-line boxes) and Escape closes. Closing a form with unsaved changes asks first. A short message confirms each save.

## How it is built

```
Browser (React)  --/api, JSON-->  FastAPI  --SQLAlchemy Core-->  SQLite file
```

The server owns every rule in Part 1: stage changes, probabilities, dates, totals and deletions. The browser works out pipeline totals itself only to show them instantly on a drop, then takes the server's figures.

### Libraries

| Need | Choice |
|---|---|
| Pages and addresses | React Router |
| Loading and saving data | TanStack Query |
| Tables | TanStack Table |
| Charts | Recharts for the line and bars; the funnel's shape is drawn for this app |
| Drag and drop | dnd-kit, which also supports the keyboard |
| Styling | Tailwind CSS, with the brand colors set up once as named values |
| Dialogs, menus and pickers | Radix UI |
| Icons | Lucide |
| Fonts | Fontsource packages |
| Checking data on the server | Pydantic, which comes with FastAPI |
| Starting both halves together | concurrently |

The plan confirms that current versions work together before they are fixed in the lock files.

### Code layout

```
backend/
  app.py          creates the app
  config.py       database location and other settings
  db.py           database connection
  clock.py        decides today's date
  fields.py       general checks, such as web address and email
  crm/            sales: its tables, organizations, contacts, deals, activities, dashboard
  seed.py         sample data
  tests/
frontend/src/
  api/            calls to the server
  components/     shared pieces: table, dialog, labels, timeline
  pages/crm/      one folder per section
scripts/          what the npm commands run
e2e/              browser tests
data/             the database file, ignored by git
```

### Data

| Table | Columns |
|---|---|
| `organizations` | id, name, website, industry, notes, created_at, updated_at |
| `contacts` | id, name, email, phone, job_title, organization_id, status, created_at, updated_at |
| `deals` | id, name, organization_id, main_contact_id, stage, lost_from_stage, value, probability, close_date, position, created_at, updated_at |
| `activities` | id, type, contact_id, deal_id, description, from_stage, to_stage, happened_at, follow_up_date, done, created_at, updated_at |

- Deleting an organization blanks `organization_id` on its contacts and deals. Deleting a contact blanks `main_contact_id`. Deleting a contact or deal deletes its activities. The database enforces this, so no code path can miss it.
- The database also enforces that an activity has exactly one of `contact_id` and `deal_id`, and that stages, statuses, types and probabilities are valid.
- `value` and `probability` are whole numbers.
- A stage change is an activity of type `stage_change`, always on a deal. Its text is made from `from_stage` and `to_stage`. Only the server can create one.
- `lost_from_stage` is set when a deal becomes Lost and cleared when it leaves Lost. It feeds the funnel.
- `position` is the card's place in its column. A move renumbers the affected columns.
- Dates are plain dates. Times are stored in UTC and shown in the computer's own time zone. One function on the server decides "today".
- Each action is saved as a whole or not at all. A stage change, its timeline entry and the new card order can't get out of step.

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
- Invalid data returns 422 with a message for each field. A missing record returns 404, and the app shows a "not found" page with a way back.

### Running the app

- `npm run dev` is the one command. If the libraries are missing or out of date it installs them first. It then starts both halves and prints the address to open, `http://localhost:5173`.
- If Node.js, uv or a free port is missing, it stops and says plainly what to do.
- The app accepts connections only from the computer it runs on, because there is no sign-in.
- The database is `data/accountable.db`, created on first start. Tests set a different location, so they never touch it.

### Ready for later

- **Sign-in and more users**: all requests pass through one place where a sign-in check can be added. Owner columns can be added to the tables.
- **Hosted database**: the database address is a single setting, and SQLAlchemy Core also works with Supabase's Postgres.
- **Changes to the tables**: the MVP creates its tables on first start. The first later change to them should bring in Alembic, so that existing data is kept.
- **Other business areas**: everything specific to sales lives in `backend/crm/` and `frontend/src/pages/crm/`, so new areas such as ERP sit beside them.

None of these are built now.

## How success is checked

| Intent criterion | Covered by | Main proof |
|---|---|---|
| 1. One command, sample data | R1, R49-R52, Running the app | Fresh copy started by following `docs/STATUS.md` |
| 2. Add, find, sort, edit, delete, reset | R3, R6-R9, R12-R13, R40, R53 | Server and browser tests, including a restart |
| 3. Filter and linked records | R10, R15-R16 | Browser tests |
| 4. Pipeline | R11, R17-R33 | Server tests of each rule; browser tests that drag cards and refresh |
| 5. Activities and follow-ups | R34-R39, R46 | Server and browser tests |
| 6. Dashboard figures | R25, R41-R48 | Server tests against a small set of data worked out by hand |
| 7. Look and brand | Look and feel, Screens | Screenshot of every screen checked against the brand |
| 8. Used end to end | R58 | Full walk-through in Chrome with a clean console |
| 9. Good enough to demo | All | Brett's own walk-through |
| 10. Quick everyday jobs | R34, R54-R55 | Timed in the walk-through |
| 11. Base to extend | How it is built | Code review |
