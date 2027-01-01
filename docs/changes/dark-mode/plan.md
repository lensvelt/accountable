# Plan: dark mode

How to build what `intent.md` asks for and `docs/spec.md` describes (R56, R63-R65, and the Color section).

The approach: every color already comes from a named value in `theme.css`. Some names do two jobs that need different colors in dark mode, so those are split first, with light mode unchanged. Dark mode is then a second set of values for the same names, switched on by `data-mode="dark"` on the page's `<html>` element. Screens never ask which mode is on. Only the button does, to show the right icon.

No new dependencies, and no server or database changes.

## Files that change

### New

- `frontend/src/lib/mode.ts`: reads the current mode, switches it, and stores the choice in the browser. Carries on if the browser refuses to store it.
- `frontend/src/components/ModeToggle.tsx`: the moon and sun button, made from the existing `IconButton` and Lucide icons.
- `frontend/src/lib/mode.test.ts`, `frontend/src/components/ModeToggle.test.tsx` and `frontend/src/theme.test.ts`: unit tests.
- `e2e/dark-mode.spec.ts`: end-to-end tests.
- `docs/changes/dark-mode/`: `dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png` and `pipeline-dark.png`.

### Foundations

- `frontend/src/theme.css`: the split names, the dark values, and `color-scheme`, which turns the browser's own scrollbars and date calendar dark.
- `frontend/index.html`: a few lines of script that set the stored mode before anything is drawn, and a link to the stylesheet.
- `frontend/src/main.tsx`: no longer loads the stylesheet, because `index.html` does.

### Header

- `frontend/src/components/Page.tsx`: the button at the far right, level with the title, after the date or the page's main buttons.
- `frontend/src/components/Loaded.tsx`, with `ContactPage.tsx`, `DealPage.tsx` and `OrganizationPage.tsx`: a record's page has no header while it loads or if loading fails, so the button is shown there too.

### Color names

These swap one color name for another, with no change to how they work.

- `frontend/src/components/`: `Button`, `Choices`, `ConfirmDialog`, `DataTable`, `DeleteDialog`, `Field`, `FormDialog`, `HoverCard`, `Label`, `Panel`, `RecordPicker` and `Toast`
- `frontend/src/lib/stages.ts`
- `frontend/src/pages/crm/dashboard/`: `DashboardPage`, `DealsWonChart`, `EntryOwner`, `Funnel`, `Headlines`, `months` and `RevenueChart`
- `frontend/src/pages/crm/pipeline/`: `Board`, `BoardCard`, `CardView`, `Column` and `PipelinePage`
- `frontend/src/pages/crm/shared/`: `ActivityForm` and `Details`

`Sidebar.tsx` stays as it is, because the sidebar is the same in both modes.

### Existing tests and documents

- `frontend/src/pages/crm/dashboard/Funnel.test.tsx`: checks two color names that change.
- `e2e/accessibility.spec.ts`: runs in both modes.
- `docs/STATUS.md`: dark mode added to what's done.
- `docs/spec.md`: only if building shows that something in it is wrong. Brett is asked first.

## Order of work

Each phase ends with `npm run check:quick` passing.

### Phase 1: Record how light mode looks now

1. Before changing any code, take screenshots of every page, dialog, open list, hover card and message, using the tests' own copy of the app and its sample data.
2. Keep them outside the project. They are for comparing in phases 2, 3 and 5, and are not committed.

### Phase 2: Split the color names, with light mode unchanged

1. In `theme.css`, give each job its own name. The light values are today's.

   - **White** is split into panels, things that float over panels (hover cards and lists), and white text that never changes.
   - **Midnight** is split into main text, text on bright colors (never changes), the solid blocks for Won and short messages with the text on them, and the tint behind dialogs.
   - **Deep Cerulean** is split into links and the focus ring, label text, and the Negotiation block (never changes).
   - **Deep Sea Green** is split into the chart lines and label text. The bar pointed at shares the label text's value.
   - **Deep Raspberry** is split into error text, label text and the delete button (never changes).
   - **Secondary gray** is split into secondary text and the Lost heading (never changes).
   - **Pale Cerulean** is split into label backgrounds and the highlighted choice in a list.
   - **Sea Mist** is split into the sidebar's text (never changes) and other buttons when pointed at.
   - **Deals won counts** get two names, for the current month and for the month pointed at.

2. Swap the names in the files listed above. Give names to the two colors written straight into the code: the funnel's white gaps and the pipeline's scrollbar.
3. Compare with the phase 1 screenshots. Every pixel should match.

### Phase 3: The button and the remembered choice

1. Write `mode.ts` and its tests. Anything stored other than "dark" counts as light, and the computer's own setting is ignored.
2. Add the script and stylesheet link to `index.html`, so the right mode is in place before the first drawing. Check that the fonts still load.
3. Write `ModeToggle.tsx` and its tests, and add it to `Page.tsx` and `Loaded.tsx`.
4. Line up the header. Today the date sits level with the summary line, not the title, and the pipeline's Add deal button also sits at the bottom of the header. Both move up to the title's level, as the spec draws it. The header keeps its height, so nothing below it moves.
5. Compare with the phase 1 screenshots. Only the top right of each page should differ.

### Phase 4: The dark values

1. Add the spec's dark colors to `theme.css`, in one block.
2. Write `theme.test.ts`, which works out the contrast of each pairing in both modes.
3. Go through every screen in dark mode at 1280 and 1440 pixels wide: hover cards, dialogs, lists, messages, errors, dragging a card, disabled boxes, the date calendar and scrollbars.
4. Anything that looks wrong is fixed by changing a named value, never by a dark rule in a screen.

### Phase 5: Proof and finish

1. Write `dark-mode.spec.ts`, and run `accessibility.spec.ts` in both modes.
2. Compare light mode with the phase 1 screenshots one last time.
3. Save the four screenshots in `docs/changes/dark-mode/`, using the sample data.
4. Update `docs/STATUS.md`, and run `npm run check` in full.

## Risks

- **Light mode changes by accident.** Around 30 files swap color names. The pixel comparison in phases 2, 3 and 5 guards against this. It can't see colors that appear only when something is pointed at, so those are checked by eye.
- **A color is missed.** One left on a fixed name could give dark text on black. The automatic accessibility check may miss text drawn inside charts, so `theme.test.ts` covers those pairings and the walk-through covers the rest.
- **A flash of light mode on opening.** The stylesheet currently arrives with the app's code, after the page has started to draw. Moving it to `index.html` fixes that, but changes how the styles and fonts load, so it is done early in phase 3 and has its own test.
- **The storage name is written twice**, in `index.html` and `mode.ts`, because the early script can't use the app's code. If they ever differ, the reload test fails.
- **The header gets tighter.** A long record name has less room beside the buttons. It is checked at 1280 pixels with the longest sample names.
- **Brief fades.** Buttons already fade between colors over about 150 milliseconds, so they finish changing just after the rest of the page. This is left as it is.
- **Tests take longer.** The accessibility tests run twice, so `npm run check` will take more than today's five minutes. If the difference is noticeable, the times given in `AGENTS.md`, `docs/STATUS.md` and the scripts need updating.

## Proof

### Unit tests

`mode.test.ts`

- Starts light with nothing stored, and with an unknown value stored.
- Switching changes the page's mode and stores the choice, in both directions.
- Switching still works when the browser refuses to store it.

`ModeToggle.test.tsx`

- Is named "Switch to dark mode" in light mode and "Switch to light mode" in dark mode.
- Works with a click and from the keyboard, and keeps focus afterwards.
- Opens showing the right name when dark mode is already on.

`theme.test.ts`

- Every text and background pairing in the spec passes 4.5 to 1 in both modes, including chart text and colors seen only when pointing.

Existing tests

- `Loaded.test.tsx` gains a case: a record's page that fails to load still has the button.
- `Funnel.test.tsx` uses the new color names, and gains a case for Won's figures.

### End-to-end tests

`dark-mode.spec.ts`

- The button turns the page background and panels dark, and the choice is still there after a reload. Switching back to light is remembered too. This is the test the intent asks for.
- The app starts light on a computer set to dark.
- The button is on all five sections, a record's page, "Page not found" and a record that no longer exists, and the mode carries from page to page.
- Text typed in the activity form, and a table's search, are kept when the mode changes.
- No flash: with the app's code held back, the page background is already dark.
- With storage blocked, the button works, and a reload goes back to light.
- Resetting the sample data leaves the choice alone.
- Hover cards, dialogs, lists and short messages use their dark colors, and the browser's own parts are set to dark.

`accessibility.spec.ts`

- Every existing check runs in both modes: all pages, record pages, dialogs, lists, errors and missing records.

Every end-to-end test also fails on a console error or a request to the internet, as now.

### By eye

- Light mode matches the phase 1 screenshots, apart from the top right of each page.
- Every screen is walked through in Chrome in dark mode.

### Done when

1. `npm run check` passes.
2. The toggle and reload test passes.
3. The four screenshots are in `docs/changes/dark-mode/`.
