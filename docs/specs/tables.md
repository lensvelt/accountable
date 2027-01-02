# Tables: Organizations, Contacts and Deals

See also: [search.md](search.md) for the top bar's search box, which finds any record by name, [records.md](records.md) for the forms and the delete warning, and [deals.md](deals.md) for when a deal is late.

## Requirements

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

## Screen

Search on the left, the status filter beside it on Contacts, then the count, and Add on the right. Rows sit in one panel, with headings that stay in view, just below the top bar, while scrolling. Edit and Delete are icon buttons with names for screen readers and on hover. They are always visible, not only on hover.

In the Deals table, the stage, value, probability and close date always show in full, down to a window 1280 pixels wide. The deal's name, organization and main contact can take two lines, and anything longer ends in "...".
