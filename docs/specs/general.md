# All sections

See also: [look-and-feel.md](look-and-feel.md) for colors, type and wording.

## Requirements

- **R1** Five sections, always reachable from the sidebar: Dashboard, Organizations, Contacts, Deals, Pipeline. The app opens on the Dashboard.
- **R2** Every page, including each record's page, has its own web address. Refresh, back and forward work as expected. An unknown address, or a record that has gone, shows a "Page not found" page with a way back to the dashboard.
- **R3** Every change to a record is saved to the database as it is made, and survives a refresh and a restart.
- **R4** If a save fails, the screen says so in plain words, keeps what was typed and never shows an unsaved change as saved. If a page can't load or refresh its data, it says why and offers to try again.
- **R5** Unknown values are shown as blank. The app never fills in a placeholder or a guess.
- **R63** Every page, including "Page not found", has a button that switches between light and dark mode. The change is immediate, and keeps the page, its data and anything typed.
- **R64** The app starts in light mode, whatever the computer's own setting. The choice is remembered in the browser, not the database, so it survives a refresh and a restart, and `npm run seed` doesn't change it. Another browser has its own choice. If the browser can't store it, the button still works until the page is reloaded.
- **R65** The chosen mode covers everything on every page: charts, dialogs, lists, messages, and the browser's own parts, such as scrollbars and the calendar in a date box. A page opens in the chosen mode, with no flash of the other.

## Frame

A fixed 208px sidebar on the left holds the name "Accountable" and the five sections, each with an icon and label. The page title sits at the top of the content area, with the page's main buttons on the right. At the far right, level with the title, is the button for light and dark mode, on every page. It is an icon button: a moon in light mode, named "Switch to dark mode", and a sun in dark mode, named "Switch to light mode", for screen readers and on hover. A record's page also has a link back to its table above the title.

## Quality

- **R54** Pages and saves respond within half a second on an ordinary laptop, with up to 2,000 records of each kind.
- **R55** Logging a call from a contact's page takes three steps: choose Call, type, save. Adding a deal needs only a name, an organization and a value.
- **R56** Every action can be done with the keyboard, focus is always visible, and normal text has a contrast of at least 4.5 to 1. Color is never the only signal. All of this holds in both modes.
- **R57** Designed for windows 1280 pixels wide and up. Narrower windows scroll rather than break.
- **R58** No errors or warnings in the browser's console.
- **R59** The app contacts nothing outside the computer while it is in use. The only way out is a link the salesperson clicks: an organization's website or a contact's email address.
- **R62** With no sign-in, the app is closed to everything but this computer. It accepts only local connections, refuses requests made by other websites, and hands out only the screens' own code, never other project files such as the database.
