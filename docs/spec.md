# Spec: Accountable

What Accountable is, what it does and how it is built, as it stands today. This is the authority on the product: if the code and this spec disagree, one of them is wrong and needs correcting.

This file is the summary. The detail is in one file for each area, in `docs/specs/`, listed under "Where the detail is" below. Together they are the spec.

Each change updates this spec, in every file it affects, to describe the product as it will be once the change is merged. `docs/TECH_STACK.md` has the stack, and `docs/STATUS.md` says how to run, test and reset the app.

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

## Where the detail is

| File | Covers | Requirements |
|---|---|---|
| [specs/general.md](specs/general.md) | What applies to every page: the sidebar and page frame, addresses, saving, switching between light and dark mode, speed, keyboard use and privacy | R1-R5, R54-R59, R62-R65 |
| [specs/tables.md](specs/tables.md) | The Organizations, Contacts and Deals tables: columns, search, filter and sorting | R6-R11, R60 |
| [specs/records.md](specs/records.md) | Every record's fields and their checks, the forms, each record's page, and deleting | R12-R16, R40, R61 |
| [specs/deals.md](specs/deals.md) | Stages, probabilities, close dates, late deals and expected revenue | R17-R26 |
| [specs/pipeline.md](specs/pipeline.md) | The board: its cards, columns, totals and dragging | R27-R33 |
| [specs/activities.md](specs/activities.md) | Activities, timelines, stage-change entries and follow-ups | R34-R39 |
| [specs/dashboard.md](specs/dashboard.md) | The headline figures, charts, Follow-ups and Recent activity | R41-R48 |
| [specs/sample-data.md](specs/sample-data.md) | What the sample data holds, and resetting it | R49-R53 |
| [specs/look-and-feel.md](specs/look-and-feel.md) | Colors in both modes, type, surfaces, movement, wording and formats, and the chosen mockup |  |
| [specs/architecture.md](specs/architecture.md) | Libraries, code layout, database tables, API, running the app, what is ready for later, and which tests prove each requirement |  |

## Reading the requirements

"Today" always means the current date on the computer running Accountable. The tests refer to IDs such as R12, so an ID keeps its meaning: new requirements take new numbers, and the numbers of removed ones aren't used again.
