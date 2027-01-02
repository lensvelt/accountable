# All sections

See also: [look-and-feel.md](look-and-feel.md) for colors, type and wording, [sign-in.md](sign-in.md) for signing in and the user menu, and [search.md](search.md) for the search box.

## Requirements

- **R1** Five sections, always reachable from the sidebar: Dashboard, Organizations, Contacts, Deals, Pipeline. The app opens on the Dashboard.
- **R2** Every page, including each record's page, has its own web address. Refresh, back and forward work as expected. An unknown address, or a record that has gone, shows a "Page not found" page with a way back to the dashboard.
- **R3** Every change to a record is saved to the database as it is made, and survives a refresh and a restart.
- **R4** If a save fails, the screen says so in plain words, keeps what was typed and never shows an unsaved change as saved. If a page can't load or refresh its data, it says why and offers to try again.
- **R5** Unknown values are shown as blank. The app never fills in a placeholder or a guess.
- **R65** The chosen mode covers everything on every page: charts, dialogs, lists, messages, and the browser's own parts, such as scrollbars and the calendar in a date box. A page opens in the right mode, with no flash of the other. With the System theme, that is the device's mode at the time.
- **R81** "Today" is the date in South Africa (Africa/Johannesburg) for everyone, wherever the app or the person is, so the whole team sees the same late deals, follow-ups and dashboard figures. Times are shown, and typed, in South African time too, so an entry's date always agrees with "today".

## Frame

A fixed 208px sidebar on the left holds the name "Accountable" and the five sections, each with an icon and label. Above the content area, a 64px top bar holds the search box on the left and the user menu on the right. It is on every page, including "Page not found", and stays in view while the page scrolls. It is the color of the page background, with no line or shadow under it. The page title sits below it, at the top of the content area, with the page's main buttons on the right. A record's page also has a link back to its table above the title.

Signed out, none of this is shown, only the sign-in screen.

## Quality

- **R54** Pages and saves respond within half a second on an ordinary laptop, with up to 2,000 records of each kind. This is the app's own work. The distance to Supabase adds to it, and so does waking the hosted app after a quiet spell.
- **R55** Logging a call from a contact's page takes three steps: choose Call, type, save. Adding a deal needs only a name, an organization and a value.
- **R56** Every action can be done with the keyboard, focus is always visible, and normal text has a contrast of at least 4.5 to 1. Color is never the only signal. All of this holds in both modes.
- **R57** Designed for windows 1280 pixels wide and up. Narrower windows scroll rather than break.
- **R58** No errors or warnings in the browser's console, apart from the browser's own note when a request is refused, such as a wrong password.
- **R82** While it is in use, a page contacts only Accountable's own server and, for signing in, the Supabase project. The server contacts only Supabase. The local copy contacts nothing outside the computer. The only other way out is a link the salesperson clicks: an organization's website or a contact's email address.
- **R83** The server checks the sign-in on every API request before doing anything else with it. It answers only to its own addresses, refuses requests made by other websites, and hands out only the screens' own code, never other project files such as `.env`. Run on a computer, it accepts connections from that computer only.
