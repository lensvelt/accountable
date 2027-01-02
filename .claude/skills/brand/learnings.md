# Learnings - Brand

Read this before starting every session. Append a new entry after any task where something
unexpected happened or a better approach was found.

## Format
- Date - Task type
- Observation: what happened
- Action: what to do differently next time
- Confidence: high / medium / low

## Entries

- 2027-01-01 - Writing the MVP spec
- Observation: white on Cerulean (3.96 to 1) and white on Raspberry (3.62 to 1) miss the 4.5 to 1 minimum for normal text. Sea Green, Marigold and Coral are also too faint for thin chart lines on white.
- Action: for small text use the darker shades in the Color section of `docs/specs/look-and-feel.md`, and check contrast by calculation before choosing a pairing.
- Confidence: high

- 2027-01-01 - Building the MVP screens
- Observation: the mockup's figures were shorter than the real ones, so "$1,438,900" nearly touched the small graphic beside it, and phone numbers were cut off in the Contacts table at 1280 pixels wide.
- Action: check every screen at 1280 with the longest realistic figures and names, not only at the mockup's width.
- Confidence: high

- 2027-01-01 - Comparing the built screens with the mockup
- Observation: looking at screenshots side by side had passed a jagged trend line, different menu icons, smaller labels and a page that scrolled by 12 pixels.
- Action: feed the mockup's own data to the app in a browser test, then compare every text's position and style, and every pixel. Different data hides small differences.
- Confidence: high

- 2027-01-01 - Specifying dark mode
- Observation: Midnight almost disappears on dark panels, and hover cards, lists and dialogs have no visible edge, because shadows hardly show.
- Action: in dark mode use the values in the Color section of `docs/specs/look-and-feel.md`: Sea Mist in place of Midnight shapes, a lighter surface for anything floating over a panel, and an almost black tint behind dialogs.
- Confidence: high

- 2027-01-01 - Building dark mode
- Observation: a pipeline card being dragged was the same color as the cards under it, so its edge was hard to see. Once it was made lighter, its ring and Late label faded into it instead. A tick on a Sea Green circle took the page's text color, and would have turned pale in dark mode.
- Action: check dragged items in dark mode, including everything drawn on them, and give anything drawn on a bright color its own fixed Midnight, never the inherited text color.
- Confidence: high

- 2027-01-01 - Changing dark mode from black to teal panels
- Observation: Brett preferred dark teal `#07313E` panels to black. On teal, the shades chosen for black (`#16323D`, and the label backgrounds) almost vanished.
- Action: show a picture of a new color scheme before building it. When a panel color changes, recalculate every surface that sits on it, not only the text.
- Confidence: high

- 2027-01-02 - Checking the screens after adding the top bar
- Observation: at 1280 wide, the Contacts and Deals tables cut off ordinary emails, names and some late dates. The "..." causes no sideways scrolling, so earlier checks had passed it.
- Action: measure each table cell for hidden text at 1280 and 1440, as well as looking at screenshots.
- Confidence: high

- 2027-01-02 - Fixing cut-off figures and split words at 1280
- Observation: Playwright's hidden browser leaves out scrollbars, so pages measured about 15 pixels wider, and pipeline cards 10 wider, than in real Chrome. A layout that just fitted would still have been cut off. Money, dates and stage labels were cut off too, not only names.
- Action: measure with `ignoreDefaultArgs: ['--hide-scrollbars']`, as `e2e/narrow-window.spec.ts` does. Check every column, and look for words split across lines.
- Confidence: high
