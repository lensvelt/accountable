# Records, forms and deleting

See also: [deals.md](deals.md) for the rules on stage, probability and close date, [activities.md](activities.md) for timelines and logging an activity, and [sign-in.md](sign-in.md) for who added and last changed a record.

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
| | When it happened | Yes | Starts as now, in South African time; can't be in the future |
| | Follow-up date | | Any date |
| | Done | | Only applies when there is a follow-up date |

- **R12** Spaces at either end of text are removed. Text that is only spaces counts as blank.
- **R13** Errors appear beside the field they are about, and say how to fix it. The server makes every check, and reports every wrong field at once.
- **R14** Names don't have to be unique. Where records with the same name could be confused, lists also show the organization or website. The lists for choosing a record can be searched by these too.
- **R15** An organization's page shows its details, contacts and deals. A contact's page shows its details, organization, deals and timeline. A deal's page shows its details, organization, main contact and timeline. Linked records are clickable, and each page has Edit and Delete. Each page also shows who added the record and who last changed it (R71).
- **R16** Adding a contact or deal from an organization's page fills in that organization. Adding a deal from a contact's page fills in the contact and their organization.
- **R61** Closing a form dialog with unsaved changes, or leaving the page while one is open, asks first.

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

## Record pages

- **Contact and deal**: two columns. The narrower left column has the details and, for a contact, their deals. The wider right column has the activity form, with the timeline below it. Each timeline entry has an icon for its type. Stage changes are smaller and quieter than activities.
- **Organization**: three columns, for its details, contacts and deals. It has no timeline.
- On all three, the details end with who added the record and who last changed it.
- A closed deal's date is called "Date won" or "Date lost". An open deal's is "Expected close date".

## Forms and dialogs

Add and Edit open in a dialog over the current page, with the first field selected. Enter saves (except in multi-line boxes) and Escape closes. After a failed save, the first field that needs correcting is selected. A short message confirms each save.

Records are chosen from a searchable list, which shows up to 50 matches and says how many more there are.
