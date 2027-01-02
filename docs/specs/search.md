# Search

See also: [tables.md](tables.md) for the separate search box that filters a table.

## Requirements

- **R75** The search box in the top bar is on every page. It finds organizations, contacts and deals whose name contains what is typed, ignoring upper and lower case, including in accented letters. Spaces at either end are ignored, and every other character, such as `%`, means itself. Only names are searched.
- **R76** Results appear while typing, grouped as Organizations, Contacts and Deals. Each group shows up to 5, and says how many more there are. Names that start with the text come first, then the rest, each in alphabetical order. A group with no matches is left out.
- **R77** Choosing a result opens that record's page, closes the list and empties the box.
- **R78** Results always match what is in the box now: a slow reply to earlier typing never replaces them. If search fails, the list says so in plain words.

## Screen

The box is on the left of the top bar, 360px wide, with a magnifying glass and the prompt "Find an organization, contact or deal". The tables' own boxes keep prompts such as "Search contacts", so the two are easy to tell apart.

The list opens under the box, over the page. Each result has its name, with a quieter line below it to tell records with the same name apart: the website for an organization, and the organization for a contact or deal. It is blank if there isn't one. A long name is cut short with "..." to fit one line.

- The down and up arrows move through the results across all the groups, and Enter opens the highlighted one. The first is highlighted to start with. Escape closes the list and keeps the text.
- With no matches, the list says, for example, `Nothing found for "halden"`.
- The number of results is announced to screen readers.
