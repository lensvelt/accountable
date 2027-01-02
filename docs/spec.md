# Spec: Accountable

What Accountable is, what it does and how it is built, as it stands today. This is the authority on the product: if the code and this spec disagree, one of them is wrong and needs correcting.

Each change updates this spec to describe the product as it will be once the change is merged. `docs/TECH_STACK.md` has the stack, and `docs/STATUS.md` says how to run, test and reset the app.

## The problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## The product

Accountable is a business management system. Today it is a complete sales CRM for one person, running on their own computer: a private Salesforce that does the everyday essentials really well. It is meant to grow into a full Business OS, including ERP.

It should feel sharp, modern and professional, and be a pleasure to use. Someone seeing it for the first time should take it for a professional product, and everyday jobs, such as logging a call or adding a deal, should take a few seconds.

**Who it is for:** one salesperson at a small company that sells to other companies, using it every day on a laptop or desktop. It is a course project, built to learn from and to demonstrate, so it holds sample data and no real business depends on it yet.

**Four kinds of record:**

- **Organization**: a company we do business with. It has many contacts and many deals.
- **Contact**: a person we deal with. A lead is a contact with the Lead status, so there is no separate list of leads.
- **Deal**: a potential sale, with an organization and a main contact.
- **Activity**: something that happened, or needs to happen, with a contact or deal.

**Five sections:**

- **Dashboard**: how sales are going at a glance, and what needs following up.
- **Organizations**, **Contacts** and **Deals**: a table of each, and a page for every record.
- **Pipeline**: the deals as cards on a board, dragged from stage to stage.

### Not included

- Sign-in, user accounts, several users, or a record of who did what
- Hosting, or use from any other computer
- Following the computer's own dark mode setting, or a layout for phones
- AI features
- Email, calendar or phone integrations
- Currencies other than US dollars
- Reports beyond the dashboard
- Tags or custom fields, or changing the pipeline stages
- Importing or exporting data

---

# Part 1: Requirements

"Today" always means the current date on the computer running Accountable. The tests refer to IDs such as R12, so an ID keeps its meaning: new requirements take new numbers, and the numbers of removed ones aren't used again.

## All sections

- **R1** Five sections, always reachable from the sidebar: Dashboard, Organizations, Contacts, Deals, Pipeline. The app opens on the Dashboard.
- **R2** Every page, including each record's page, has its own web address. Refresh, back and forward work as expected. An unknown address, or a record that has gone, shows a "Page not found" page with a way back to the dashboard.
- **R3** Every change to a record is saved to the database as it is made, and survives a refresh and a restart.
- **R4** If a save fails, the screen says so in plain words, keeps what was typed and never shows an unsaved change as saved. If a page can't load or refresh its data, it says why and offers to try again.
- **R5** Unknown values are shown as blank. The app never fills in a placeholder or a guess.
- **R63** Every page, including "Page not found", has a button that switches between light and dark mode. The change is immediate, and keeps the page, its data and anything typed.
- **R64** The app starts in light mode, whatever the computer's own setting. The choice is remembered in the browser, not the database, so it survives a refresh and a restart, and `npm run seed` doesn't change it. Another browser has its own choice. If the browser can't store it, the button still works until the page is reloaded.
- **R65** The chosen mode covers everything on every page: charts, dialogs, lists, messages, and the browser's own parts, such as scrollbars and the calendar in a date box. A page opens in the chosen mode, with no flash of the other.

## Tables: Organizations, Contacts and Deals

- **R6** A search box filters rows as you type, ignoring upper and lower case. It looks in every text column shown, not in numbers or dates.
- **R7** Clicking a column heading sorts by it; clicking again reverses the order. An arrow shows the direction. Blanks always sort last. Stages sort in pipeline order and statuses as Lead, Qualified, Customer, not alphabetically.
- **R8** An Add button opens the form for a new record. Each row has Edit and Delete. Clicking the record's name opens its page.
- **R9** A count shows how many records are listed, such as "60 contacts", or "12 of 60 contacts" when searched or filtered. If nothing matches, the table says so and offers to clear the search and filter.

| Table | Columns | First sorted by |
|---|---|---|
| Organizations | Name, Industry, Website, Contacts (count), Open deals (count), Open value | Name |
| Contacts | Name, Organization, Job title, Email, Phone, Status | Name |
| Deals | Name, Organization, Main contact, Stage, Value, Probability, Close date | Close date, earliest first |

- **R10** Contacts has a status filter: All, Lead, Qualified, Customer. It works together with the search.
- **R11** Late deals stand out in the Deals table with a "Late" label as well as color.
- **R60** The search, filter and sorting are kept in the page's address, so Back returns to the same view and the same place in the list. Clicking the section in the sidebar starts afresh.

## Records and forms

| Record | Field | Required | Rules |
|---|---|---|---|
| Organization | Name | Yes | Up to 200 characters |
| | Website | | A web address, up to 2,000 characters; `https://` is added if left off; only `http` and `https` are accepted |
| | Industry | | Free text, up to 200 characters, suggesting industries already in use |
| | Notes | | Up to 5,000 characters |
| Contact | Name | Yes | Up to 200 characters |
| | Email | | Must look like an email address; up to 254 characters |
| | Phone | | Free text, up to 50 characters |
| | Job title | | Up to 200 characters |
| | Organization | | Chosen from the list |
| | Status | Yes | Lead, Qualified or Customer; starts as Lead |
| Deal | Name | Yes | Up to 200 characters |
| | Organization | Yes | Chosen from the list |
| | Value | Yes | Whole US dollars, from 0 to 999,999,999; a typed `$` or comma is ignored |
| | Main contact | | Any contact; those at the chosen organization are listed first |
| | Stage | Yes | Starts as New, or the column it was added from |
| | Probability | Yes | Whole number from 0 to 100%; starts at the stage's usual figure |
| | Close date | When closed | Expected date while open, actual date once won or lost |
| Activity | Type | Yes | Note, Call or Email; starts as Note |
| | Description | Yes | Up to 5,000 characters |
| | When it happened | Yes | Starts as now; can't be in the future |
| | Follow-up date | | Any date |
| | Done | | Only applies when there is a follow-up date |

- **R12** Spaces at either end of text are removed. Text that is only spaces counts as blank.
- **R13** Errors appear beside the field they are about, and say how to fix it. The server makes every check, and reports every wrong field at once.
- **R14** Names don't have to be unique. Where records with the same name could be confused, lists also show the organization or website. The lists for choosing a record can be searched by these too.
- **R15** An organization's page shows its details, contacts and deals. A contact's page shows its details, organization, deals and timeline. A deal's page shows its details, organization, main contact and timeline. Linked records are clickable, and each page has Edit and Delete.
- **R16** Adding a contact or deal from an organization's page fills in that organization. Adding a deal from a contact's page fills in the contact and their organization.
- **R61** Closing a form dialog with unsaved changes, or leaving the page while one is open, asks first.

## Deal rules

- **R17** Stages and their usual probabilities:

| New | Qualified | Proposal | Negotiation | Won | Lost |
|---|---|---|---|---|---|
| 10% | 25% | 50% | 75% | 100% | 0% |

- **R18** New, Qualified, Proposal and Negotiation are the open stages. Won and Lost are closed.
- **R19** When a deal changes stage, by dragging or through the form, its probability becomes the new stage's usual figure. In the form, the new probability and close date show straight away, and the salesperson can change them before saving.
- **R20** A probability set by hand is kept until the stage next changes. Won is always 100% and Lost always 0%.
- **R21** Moving to Won or Lost sets the close date to today. It can be edited afterwards, but while the deal is closed it can't be blank or in the future. In the form, a date chosen along with the new stage is used instead of today.
- **R22** Moving from Won or Lost to an open stage clears the close date, unless a new one is chosen in the same form. Keeping the old date would make the deal look late from the next day.
- **R23** A deal created directly as Won or Lost follows R20 and R21. Creating a deal doesn't write a stage-change entry.
- **R24** A deal is late when it is open and its close date is before today. A deal due today isn't late.
- **R25** Expected revenue is value times probability, added up over the open deals. Totals are worked out exactly and rounded to the nearest dollar only when shown.
- **R26** A deal whose organization was deleted can still be edited and moved with its organization blank. Otherwise, a deal's organization can be changed but not removed.

## Pipeline

- **R27** Six columns in stage order, with one card per deal. A card shows the deal's name, organization, value, probability and close date, and a "Late" label if it is late. Clicking a card opens the deal.
- **R28** A card can be dropped anywhere in any column, including an empty one, and stays there after a refresh.
- **R29** Each column shows its number of deals, total value and expected revenue. The board shows the total value and expected revenue of open deals only. For the Won and Lost columns, expected revenue uses their 100% and 0%.
- **R30** All these figures change as soon as the card is dropped. Several cards can be moved quickly, one after another. If a save then fails, that card and the figures go back and a message explains; the other moves are kept.
- **R31** Each column has an Add deal button, which opens the form at that stage. New deals go to the top of their column. So do deals whose stage is changed through the form.
- **R32** Cards can also be moved with the keyboard: Space picks up and drops, the arrow keys choose the place, Escape puts the card back and Enter opens the deal. Each step is announced to screen readers.
- **R33** Moving within a column changes only the order: no stage-change entry, and no change to probability or close date.

## Activities and timelines

- **R34** An activity belongs to exactly one contact or one deal. It is logged from that record's page, where the form is ready to type in without opening anything else.
- **R35** Timelines run newest first, by when each thing happened. Entries from the same moment show the latest added first.
- **R36** A deal's timeline shows its activities and stage changes. A contact's timeline shows their own activities plus those of every deal where they are currently the main contact, each naming and linking to its deal. If the main contact changes, the deal's entries move to the new contact's timeline.
- **R37** Activities can be edited and deleted from any timeline they appear in. Deleting asks first.
- **R38** Each change of stage adds an entry such as "Moved from Proposal to Negotiation". These entries are history the app writes itself, so they can't be edited or deleted by hand.
- **R39** A follow-up is an activity with a follow-up date that isn't marked done. It is overdue if its date is before today, and otherwise upcoming. It can be marked done, or not done, from the timeline. Removing the follow-up date also clears the done mark.

## Deleting

- **R40** Deleting always asks first. The message names the record and gives the actual numbers affected, leaving out anything that is zero. The safe choice, Cancel, is selected by default, and Delete can't be pressed until the numbers are shown.

| Deleting | What happens | Example message |
|---|---|---|
| Organization | Its contacts and deals stay, with organization blank | "Delete Northwind Supply? Its 4 contacts and 3 deals will be kept, with no organization." |
| Contact | Their deals stay, with main contact blank. Activities logged on the contact go; those logged on deals stay | "Delete Dana Reyes? Their 2 deals will be kept, with no main contact. 5 activities logged on this contact will be deleted, including 1 open follow-up." |
| Deal | Its activities and stage changes go | "Delete Warehouse refit? Its 6 activities will be deleted, including 2 open follow-ups, along with its stage history." |
| Deal won in the last 12 months | As above, and the dashboard's past figures drop | Adds: "The $48,000 won in March 2026 will no longer count on the dashboard." |
| Activity | Only that activity goes, with any follow-up | "Delete this call?", then its description and "Its follow-up will be deleted too." |

Deleting an organization or contact never changes the dashboard's past figures.

## Dashboard

"The last 12 months" means this calendar month and the 11 before it. A month with no sales shows as zero. Won deals count in the month of their close date.

- **R41** Headline figures: revenue won this month, deals won this month, open pipeline value, and expected revenue. The first two also show last month's figure for comparison.
- **R42** Line chart: revenue won in each of the last 12 months.
- **R43** Bar chart: number of deals won in each of the last 12 months.
- **R44** Open pipeline: for each open stage, the number of deals, total value and expected revenue.
- **R45** Sales funnel: the value reaching New, Qualified, Proposal, Negotiation and Won. It includes all open deals, and deals closed in the last 12 months. An open deal counts up to its current stage. A won deal counts at every stage. A lost deal counts up to the stage it was lost from: one moved from Won to Lost counts up to Negotiation, and one created as Lost counts at New only.
- **R46** Follow-ups: every one not yet done, with overdue ones first, then upcoming, each by date. Each shows its description, its contact or deal, the organization and its date, and can be marked done there and then.
- **R47** Recent activity: the 10 latest activities and stage changes, each linking to its contact or deal.
- **R48** All figures match the database each time the dashboard is opened, and update when a follow-up is marked done.

## Sample data

- **R49** Created only when the database is new. If someone deletes every record, the app stays empty after a restart.
- **R50** 24 organizations across at least 8 industries, 60 contacts at every status, 70 deals at every stage and 150 activities, not counting stage changes. All are invented, with email addresses and websites under the reserved `example.com` domain.
- **R51** Dates are relative to the day it is created: deals won in each of the last 12 months, including this one even on the 1st; some lost deals; open deals closing over the next 3 months; 4 to 6 late deals; and follow-ups both overdue and due within a week. As the data ages, more deals look late and recent months look empty.
- **R52** Deals' stage histories make sense: a deal in Negotiation has the entries that took it there.
- **R53** `npm run seed` replaces everything with fresh sample data, whether or not the app is running, and says when it has finished.

## Quality

- **R54** Pages and saves respond within half a second on an ordinary laptop, with up to 2,000 records of each kind.
- **R55** Logging a call from a contact's page takes three steps: choose Call, type, save. Adding a deal needs only a name, an organization and a value.
- **R56** Every action can be done with the keyboard, focus is always visible, and normal text has a contrast of at least 4.5 to 1. Color is never the only signal. All of this holds in both modes.
- **R57** Designed for windows 1280 pixels wide and up. Narrower windows scroll rather than break.
- **R58** No errors or warnings in the browser's console.
- **R59** The app contacts nothing outside the computer while it is in use. The only way out is a link the salesperson clicks: an organization's website or a contact's email address.
- **R62** With no sign-in, the app is closed to everything but this computer. It accepts only local connections, refuses requests made by other websites, and hands out only the screens' own code, never other project files such as the database.

---

# Part 2: Design

## Look and feel

The brand skill, in `.claude/skills/brand/`, is the authority on the brand. This section applies it to the product. The app has a light mode, which is the default, and a dark mode. They differ only in color: layout, type, sizes and movement are the same.

### Color

| Use | Light mode | Dark mode |
|---|---|---|
| Page background | `#F0F4F5` | `#04232E` |
| Panels, cards, dialogs, inputs | White | Dark teal `#07313E` |
| Hover cards, lists to choose from, and a pipeline card being dragged | White | `#16404F` |
| Main text | Midnight `#073B4C` | Sea Mist `#CDD8DB` |
| Secondary text | `#4A6672` | `#A9BBC2` |
| Main button, active menu item | Sea Green `#06D6A0` with Midnight text | The same |
| Other buttons | `#E3EAEC` with Midnight text | `#1A4655` with Sea Mist text |
| Other buttons when pointed at, highlighted choice in a list | Sea Mist `#CDD8DB` for buttons, `#DFF0F6` for choices | `#285567` for buttons, `#204E5F` for choices |
| Sidebar | Midnight with Sea Mist `#CDD8DB` text | The same |
| Input outlines | `#6B8591` | The same |
| Links, focus ring | Deep Cerulean `#0C6A8A` | `#5CBFE0` |
| Delete button | Deep Raspberry `#C2224B` with white text | The same |
| Error text | Deep Raspberry `#C2224B` | `#FF8DA6` |
| Short messages, such as "Contact saved" | Midnight with white text | Sea Mist with Midnight text |
| Behind an open dialog | Midnight at 40% | Almost black `#010C10` at 60% |

In light mode, small labels use a pale tint with darker text of the same color. In dark mode they use a dark tint with lighter text. Every pairing of text and background, above and below, passes 4.5 to 1.

| Name | Shape color | Label text | Label background | Used for |
|---|---|---|---|---|
| Sea Green | `#06D6A0` | `#04775A` | `#DDF8F0` | New; Customer |
| Marigold | `#FFC145` | `#855300` | `#FFF3DA` | Qualified stage; Qualified status |
| Coral | `#F78C6B` | `#A63F1C` | `#FEEDE7` | Proposal |
| Cerulean | `#118AB2` | `#0C6A8A` | `#DFF0F6` | Negotiation; Lead |
| Midnight | `#073B4C` | White | `#073B4C` | Won, with a tick |
| Gray | `#6B8591` | `#4A6672` | `#E3EAEC` | Lost |
| Raspberry | `#EF476F` | `#C2224B` | `#FDE8ED` | Late and overdue only |

In dark mode the shape colors stay the same, except Won:

| Name | Shape color | Label text | Label background |
|---|---|---|---|
| Sea Green | `#06D6A0` | `#5FE8C4` | `#0B4F43` |
| Marigold | `#FFC145` | `#FFD27A` | `#57451A` |
| Coral | `#F78C6B` | `#FBB39C` | `#683A2C` |
| Cerulean | `#118AB2` | `#7CCBE6` | `#0D4F69` |
| Won | Sea Mist `#CDD8DB` | Midnight | `#CDD8DB` |
| Gray | `#6B8591` | `#A9BBC2` | `#1A4655` |
| Raspberry | `#EF476F` | `#FF9DB3` | `#6B2440` |

- Every color is a named value, set for both modes in one place, `theme.css`. Screens use the names and never set a color for one mode themselves.
- Text on a bright color, such as the main button, stays Midnight in both modes.
- Midnight would almost disappear on the dark panels, so Won and short messages turn Sea Mist in dark mode.
- Shadows hardly show in dark mode. Dialogs stand out because the page behind them is darkened, and hover cards, lists and a card being dragged because they are lighter than what is under them.
- Stage and status labels always carry their name.
- White on the brand's own Cerulean or Raspberry is too faint for small text, at 3.96 and 3.62 to 1. The darker versions go behind or as small text, and the exact brand colors are for larger shapes.
- Raspberry is the alert color, so Won isn't given it even though it is fifth in the brand's order.

### Type

- **Instrument Sans** for headings, labels and body text. Body text is 15px, page titles 28px.
- **JetBrains Mono** for money, percentages, counts and dates. Numbers in tables line up on the right.
- **Instrument Serif** in one place only: the summary line at the top of the dashboard.

All three are bundled with the app, because loading them from Google would need the internet.

### Surfaces and movement

- Panels have 16px rounded corners and no outline, with a very soft shadow. Cards and inputs have 10px corners.
- No border on one edge of a panel, no line across the top of a page, and no gradient fills, with one exception: the area under the revenue line.
- Movement is brief (about 150 to 200 milliseconds) and only where it helps, such as a dialog opening. Charts are the exception: they take about a second to rise into place when the dashboard opens, and to glide from old figures to new ones when the data changes. It is switched off for people whose computer asks for reduced motion.

### Words and formats

- Plain business English, short labels, no exclamation marks. US spelling in the app, to match "Organizations" and US dollars.
- Buttons say what they do: "Add deal", "Save contact", "Delete organization".
- Money: `$48,000`. Where space is short, such as chart axes: `$48K`, `$1.2M`. Pointing at a headline figure, month or stage shows the full figure.
- Dates: `Mar 14, 2026`. A date box shows the computer's own format.
- Follow-ups not yet done say "Today", "Tomorrow", "3 days overdue" or the date. These, and Recent activity on the dashboard, leave out this year, such as `Mar 14`. Recent activity shows only the time for today.
- Empty areas say what belongs there and have the next step close by, such as "No deals in Proposal" under that column's Add deal button.

## Screens

The dashboard and pipeline follow the chosen mockup, `docs/mockups/mockup-chosen.html`, and its screenshots: `mockup-chosen-dashboard.png`, `mockup-chosen-dashboard-hover.png` and `mockup-chosen-pipeline.png`. The other screens take their style from these two. The mockup shows light mode only. Where a mockup and this spec differ, this spec wins.

### Frame

A fixed 208px sidebar on the left holds the name "Accountable" and the five sections, each with an icon and label. The page title sits at the top of the content area, with the page's main buttons on the right. At the far right, level with the title, is the button for light and dark mode, on every page. It is an icon button: a moon in light mode, named "Switch to dark mode", and a sun in dark mode, named "Switch to light mode", for screen readers and on hover. A record's page also has a link back to its table above the title.

### Dashboard

```
+----------+-----------------------------------------------------------+
| Account- | Dashboard                               Mar 14, 2026  (o) |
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

- Today's date is at the top right, just left of the light and dark mode button, drawn as `(o)` above.
- Four panels across the top hold the headline figures, each with a short line of context below it: last month's figure, the number of open deals, or "Value times probability". Each also has a small live graphic: a trend line of 12 months' revenue, mini bars of the last 8 months' deals, the open stages as a split bar, and a ring showing expected revenue as a share of the open pipeline. Figures of $10 million or more are shortened to fit, and the graphics shrink in windows narrower than about 1,540 pixels.
- Below them, the charts take the wider left side. Follow-ups and Recent activity share a 372px column on the right, which ends level with the charts.
- The summary line is built from real figures. With nothing outstanding it says "No overdue follow-ups and no late deals."
- **Revenue won**: the centerpiece, with the 12-month total beside its title. A smooth deep Sea Green curve (`#04775A`) over a Sea Green area that fades towards the bottom. The curve passes through every month's exact figure and never goes beyond the months on either side. The best month is marked with its figure. The current month is dotted, because it isn't finished. A faint dotted line marks the average of the 11 finished months. Plain Sea Green is too faint for a thin line on white, but not on dark teal, so in dark mode the curve is Sea Green `#06D6A0`.
- **Deals won**: rounded Sea Green bars on tracks in the page background color, with the count inside each and the total beside the title. The current month is fainter, and in dark mode its count is white. The month pointed at is deep Sea Green with a white count, or in dark mode light Sea Green `#5FE8C4` with a Midnight count.
- **Open pipeline**: one horizontal bar per open stage, in its stage color. The full bar is total value and the solid part is expected revenue, with both figures written above it.
- **Sales funnel**: one flowing shape that narrows from New on the left to Won on the right, in stage colors. Negotiation uses deep Cerulean so its white figures are readable. Won's figures are white, or Midnight in dark mode. The gaps between stages are the panel's color. Each stage shows its name, its value, its share of the value at New, and the share that moved on to the next stage. Won shows the number of deals instead of a share moved on. Figures that don't fit inside a stage go above it.
- Pointing at a month highlights it in both the revenue and deals won charts, and a small card shows the month, revenue, number of deals and the change from the month before. Pointing at a stage in the funnel or the open pipeline fades the others and shows its exact figures.
- The revenue chart can be read with the left and right arrow keys, and Home and End. Each chart also has a text version for screen readers.
- The Follow-ups and Recent activity panels each scroll inside themselves when the list is long.

### Tables

Search on the left, the status filter beside it on Contacts, then the count, and Add on the right. Rows sit in one panel, with headings that stay in view while scrolling. Edit and Delete are icon buttons with names for screen readers and on hover. They are always visible, not only on hover.

### Record pages

- **Contact and deal**: two columns. The narrower left column has the details and, for a contact, their deals. The wider right column has the activity form, with the timeline below it. Each timeline entry has an icon for its type. Stage changes are smaller and quieter than activities.
- **Organization**: three columns, for its details, contacts and deals. It has no timeline.
- A closed deal's date is called "Date won" or "Date lost". An open deal's is "Expected close date".

### Pipeline

- Open value and expected revenue sit under the page title, with Add deal on the right.
- Six equal columns fill the width, at least 160px each. The page itself doesn't scroll. Each column's cards scroll on their own, while its heading and Add deal button stay in view.
- A column's heading is a solid block in its stage color, with the stage name, number of deals, total value (largest) and expected revenue. New, Qualified and Proposal have Midnight text. Negotiation uses deep Cerulean `#0C6A8A`, Won uses Midnight and Lost uses dark gray `#4A6672`, all with white text, so the small figures stay readable. The headings are the same in dark mode, except that Won is Sea Mist with Midnight text.
- Each column's Add deal button is directly under its heading, where the new card will appear.
- Cards are white, or dark teal in dark mode, straight on the page background. Each has the deal's name and organization, then its value, with the close date below. A ring at the top right fills to show the probability, with the percentage written inside it. The "Late" label sits beside the value.
- While a card is dragged, a marker shows where it will land. In dark mode the card turns a lighter teal `#16404F`, so it stands out from the cards under it. The unfilled part of its ring turns `#285567` and its Late label's background `#7A2A4A`, so they stand out too.

### Forms and dialogs

Add and Edit open in a dialog over the current page, with the first field selected. Enter saves (except in multi-line boxes) and Escape closes. After a failed save, the first field that needs correcting is selected. A short message confirms each save.

Records are chosen from a searchable list, which shows up to 50 matches and says how many more there are.

The form for logging an activity is always open on the contact's or deal's page, not in a dialog. Editing an activity uses a dialog.

## How it is built

```
Browser (React)  --/api, JSON-->  FastAPI  --SQLAlchemy Core-->  SQLite file
```

The server owns every rule in Part 1: stage changes, probabilities, dates, totals and deletions. The browser works some of them out too, only to show them at once: pipeline totals on a drop, and the probability and close date when a stage is chosen in the form. The server's figures always win.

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
