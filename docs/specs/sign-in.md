# Sign-in, people and the user menu

See also: [hosting.md](hosting.md) for setting up Supabase, [general.md](general.md) for the top bar and privacy, and [look-and-feel.md](look-and-feel.md) for the colors of each theme.

## Requirements

### Signing in and out

- **R66** Signed out, every address shows the sign-in screen and nothing else, and every API route refuses. After signing in, the page at that address opens.
- **R67** People sign in with an email and password. There is no sign-up page and no password reset: accounts are added, removed and given new passwords in Supabase. The local copy has made-up people instead (R85). If sign-in fails, the screen says why in plain words and keeps the email. It doesn't say whether the email or the password was wrong.
- **R68** A browser stays signed in through a refresh and a restart, until the person signs out. Signing out affects that browser only, in all its tabs, and clears the records it had loaded. If a sign-in ends for another reason, such as the account being removed, the sign-in screen appears and says so. This is the one case where unsaved typing is lost. Losing the internet connection doesn't sign anyone out.

### People

- **R69** A person's name and initials are worked out from their email, and nobody types them in. The name is the part before the `@`, without anything from a `+` onwards, split at dots, hyphens and underscores, with each word starting with a capital. The initials are the first letters of the first and last words, or one letter if there is only one word. So `dana.reyes@example.com` is "Dana Reyes", DR, and `dana@example.com` is "Dana", D.
- **R70** Every organization, contact, deal and activity, including stage changes, records who added it and who last changed it. The server takes the person from their sign-in, and refuses a request that tries to name someone. Changing the stage, marking a follow-up done or not done, and saving an edit all count as a change. Reordering cards within a column doesn't, and neither does a link being blanked because another record was deleted.
- **R71** Each record's page shows who added it and when, and who last changed it and when. Each timeline entry shows who added it. Names stay after a person's account is removed.
- **R72** Everyone who signs in sees the same records and can do everything. Other people's changes appear when a page is opened, refreshed or returned to, not while it is being looked at. An edit saves only the fields that were changed, so two people can change different fields of one record. If they change the same field, the last save wins.

### The local copy

- **R85** The local copy has three made-up people, the ones in its sample data (R84), who share one made-up password. They sign in through the same screen and the same checks as in the shared app, and stay signed in when the app restarts. `npm run dev` prints their emails and the password. None of them can sign in to the shared app.

### Theme

- **R73** The user menu offers three themes: Light, Dark and System, with the current choice marked. A change is immediate, and keeps the page, its data and anything typed. System follows the device's setting, including when it changes while the app is open.
- **R74** The theme is Light until someone chooses another. The choice is remembered in the browser, not the database, so it survives a refresh, a restart and signing out, and `npm run seed` doesn't change it. Another browser has its own choice. The sign-in screen uses it too. If the browser can't store it, it still works until the page is reloaded.

## Sign-in screen

One panel in the middle of the page background, without the sidebar or top bar. It holds the name "Accountable", the Email and Password boxes and a "Sign in" button. Email is selected first, and Enter signs in. While it is signing in, the button can't be pressed again. Browsers and password managers can fill in both boxes.

| When | Message |
|---|---|
| A box is empty | "Enter your email." or "Enter your password." beside it |
| The details are wrong | "That email and password don't match an account." |
| Supabase can't be reached | "Can't reach the sign-in service. Check your internet connection, then try again." |
| A sign-in ended by itself | "You have been signed out. Sign in again to carry on." |

## User menu

A round button with the person's initials sits at the far right of the top bar, on every page. Its name for screen readers, and on hover, is "Menu for Dana Reyes". The menu holds, from the top:

1. The person's name, with their full email below it. A long email wraps, so all of it can be read.
2. Theme: Light, Dark and System.
3. Sign out.

Choosing a theme leaves the menu open. Escape or a click elsewhere closes it.

## Who added a record

The details on a record's page end with two quiet lines, "Added by Dana Reyes, Mar 14, 2026" and "Last changed by Sam Okoye, Mar 16, 2026". The second is left out until someone changes the record. In a timeline, the name sits beside the entry's date and time. The tables, pipeline cards and dashboard don't show it, because they have no room to spare.
