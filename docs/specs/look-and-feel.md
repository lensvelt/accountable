# Look and feel

The brand skill, in `.claude/skills/brand/`, is the authority on the brand. This file applies it to the product. The app has a light mode and a dark mode. The user menu chooses between them, or follows the device ([sign-in.md](sign-in.md)). They differ only in color: layout, type, sizes and movement are the same.

## Color

| Use | Light mode | Dark mode |
|---|---|---|
| Page background | `#F0F4F5` | `#04232E` |
| Panels, cards, dialogs, inputs | White | Dark teal `#07313E` |
| Hover cards, lists to choose from, search results, the user menu, and a pipeline card being dragged | White | `#16404F` |
| Main text | Midnight `#073B4C` | Sea Mist `#CDD8DB` |
| Secondary text | `#4A6672` | `#A9BBC2` |
| Main button, active sidebar item, the circle behind a person's initials | Sea Green `#06D6A0` with Midnight text | The same |
| Other buttons | `#E3EAEC` with Midnight text | `#1A4655` with Sea Mist text |
| Other buttons when pointed at, highlighted choice in a list | Sea Mist `#CDD8DB` for buttons, `#DFF0F6` for choices | `#285567` for buttons, `#204E5F` for choices |
| Sidebar | Midnight with Sea Mist `#CDD8DB` text | The same |
| Input outlines | `#6B8591` | The same |
| Links, focus ring | Deep Cerulean `#0C6A8A` | `#5CBFE0` |
| Delete button | Deep Raspberry `#C2224B` with white text | The same |
| Error text | Deep Raspberry `#C2224B` | `#FF8DA6` |
| Short messages, such as "Contact saved" | Midnight with white text | Sea Mist with Midnight text |
| Behind an open dialog | Midnight at 40% | Almost black `#010C10` at 60% |

In light mode, small labels use a pale tint with darker text of the same color. In dark mode they use a dark tint with lighter text. Every pairing of text and background, above and below, passes 4.5 to 1.

| Name | Shape color | Label text | Label background | Used for |
|---|---|---|---|---|
| Sea Green | `#06D6A0` | `#04775A` | `#DDF8F0` | New; Customer |
| Marigold | `#FFC145` | `#855300` | `#FFF3DA` | Qualified stage; Qualified status |
| Coral | `#F78C6B` | `#A63F1C` | `#FEEDE7` | Proposal |
| Cerulean | `#118AB2` | `#0C6A8A` | `#DFF0F6` | Negotiation; Lead |
| Midnight | `#073B4C` | White | `#073B4C` | Won, with a tick |
| Gray | `#6B8591` | `#4A6672` | `#E3EAEC` | Lost |
| Raspberry | `#EF476F` | `#C2224B` | `#FDE8ED` | Late and overdue only |

In dark mode the shape colors stay the same, except Won:

| Name | Shape color | Label text | Label background |
|---|---|---|---|
| Sea Green | `#06D6A0` | `#5FE8C4` | `#0B4F43` |
| Marigold | `#FFC145` | `#FFD27A` | `#57451A` |
| Coral | `#F78C6B` | `#FBB39C` | `#683A2C` |
| Cerulean | `#118AB2` | `#7CCBE6` | `#0D4F69` |
| Won | Sea Mist `#CDD8DB` | Midnight | `#CDD8DB` |
| Gray | `#6B8591` | `#A9BBC2` | `#1A4655` |
| Raspberry | `#EF476F` | `#FF9DB3` | `#6B2440` |

- Every color is a named value, set for both modes in one place, `theme.css`. Screens use the names and never set a color for one mode themselves.
- Text on a bright color, such as the main button, stays Midnight in both modes.
- Midnight would almost disappear on the dark panels, so Won and short messages turn Sea Mist in dark mode.
- Shadows hardly show in dark mode. Dialogs stand out because the page behind them is darkened, and hover cards, lists and a card being dragged because they are lighter than what is under them.
- Stage and status labels always carry their name.
- White on the brand's own Cerulean or Raspberry is too faint for small text, at 3.96 and 3.62 to 1. The darker versions go behind or as small text, and the exact brand colors are for larger shapes.
- Raspberry is the alert color, so Won isn't given it even though it is fifth in the brand's order.

## Type

- **Instrument Sans** for headings, labels and body text. Body text is 15px, page titles 28px.
- **JetBrains Mono** for money, percentages, counts and dates. Numbers in tables line up on the right.
- **Instrument Serif** in one place only: the summary line at the top of the dashboard.

All three are bundled with the app, so that no page has to contact Google.

## Surfaces and movement

- Panels have 16px rounded corners and no outline, with a very soft shadow. Cards and inputs have 10px corners.
- No border on one edge of a panel, no line across the top of a page, and no gradient fills, with one exception: the area under the revenue line.
- Movement is brief (about 150 to 200 milliseconds) and only where it helps, such as a dialog opening. Charts are the exception: they take about a second to rise into place when the dashboard opens, and to glide from old figures to new ones when the data changes. It is switched off for people whose computer asks for reduced motion.

## Words and formats

- Plain business English, short labels, no exclamation marks. US spelling in the app, to match "Organizations" and US dollars.
- Buttons say what they do: "Add deal", "Save contact", "Delete organization".
- Money: `$48,000`. Where space is short, such as chart axes: `$48K`, `$1.2M`. Pointing at a headline figure, month or stage shows the full figure.
- Dates: `Mar 14, 2026`. A date box shows the computer's own format. Times are South African time.
- Follow-ups not yet done say "Today", "Tomorrow", "3 days overdue" or the date. These, and Recent activity on the dashboard, leave out this year, such as `Mar 14`. Recent activity shows only the time for today.
- Empty areas say what belongs there and have the next step close by, such as "No deals in Proposal" under that column's Add deal button.

## Screens

The dashboard and pipeline follow the chosen mockup, `docs/mockups/mockup-chosen.html`, and its screenshots: `mockup-chosen-dashboard.png`, `mockup-chosen-dashboard-hover.png` and `mockup-chosen-pipeline.png`. The other screens take their style from these two. The mockup shows light mode only, and was drawn before the top bar. Where a mockup and this spec differ, this spec wins.
