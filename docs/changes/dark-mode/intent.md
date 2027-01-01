# Intent: dark mode

## Problem

Accountable only has a light mode, and some people prefer a dark screen.

## Proposed outcome

A dark mode with a toggle on every page, across every section.

- The toggle sits at the top right of every page, level with the page title. On the dashboard it is beside the date; on other pages it is beside the page's main buttons, where there are any.
- As the brand skill says, the page background is `#04232E`, and panels, cards and dialogs are dark teal, `#07313E`. Brett chose this over pure black after seeing both. The small cards that appear when pointing at a chart, and the lists for choosing a record, are a lighter teal, `#16404F`, because they open on top of panels and would have no visible edge.
- Won is Sea Mist `#CDD8DB` with Midnight text in dark mode: its pipeline heading, label and part of the sales funnel. Midnight would almost disappear there. Lost stays a darker gray, so the two can't be confused.

## Constraints

- Light mode stays the default, and the app remembers the choice in the browser, not the database.
- Light mode looks exactly as it does today, apart from the toggle, and the dashboard's date and the pipeline's Add deal button, which move up level with the page title to sit beside it.
- Colors stay in one place, as tokens, with no scattered overrides.
- Text in dark mode meets the same contrast rules as spec.md.
- Charts, dialogs and messages follow the mode too.
- No new dependencies unless the plan makes the case for one.

## Not in this change

- Following the device's own dark mode setting.
- A layout for phones.

## Success criteria

1. npm run check passes.
2. A new end-to-end test proves that the toggle works and is remembered after a reload.
3. Screenshots of the dashboard and the pipeline in both modes are saved in docs/changes/dark-mode/.
