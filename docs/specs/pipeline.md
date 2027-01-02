# Pipeline

See also: [deals.md](deals.md) for what a change of stage does, and [look-and-feel.md](look-and-feel.md) for the stage colors and the chosen mockup.

## Requirements

- **R27** Six columns in stage order, with one card per deal. A card shows the deal's name, organization, value, probability and close date, and a "Late" label if it is late. Clicking a card opens the deal.
- **R28** A card can be dropped anywhere in any column, including an empty one, and stays there after a refresh.
- **R29** Each column shows its number of deals, total value and expected revenue. The board shows the total value and expected revenue of open deals only. For the Won and Lost columns, expected revenue uses their 100% and 0%.
- **R30** All these figures change as soon as the card is dropped. Several cards can be moved quickly, one after another. If a save then fails, that card and the figures go back and a message explains; the other moves are kept.
- **R31** Each column has an Add deal button, which opens the form at that stage. New deals go to the top of their column. So do deals whose stage is changed through the form.
- **R32** Cards can also be moved with the keyboard: Space picks up and drops, the arrow keys choose the place, Escape puts the card back and Enter opens the deal. Each step is announced to screen readers.
- **R33** Moving within a column changes only the order: no stage-change entry, and no change to probability or close date.

## Screen

- Open value and expected revenue sit under the page title, with Add deal on the right.
- Six equal columns fill the width, at least 160px each. The page itself doesn't scroll, and the board fits the height left under the top bar and title. Each column's cards scroll on their own, while its heading and Add deal button stay in view.
- A column's heading is a solid block in its stage color, with the stage name, number of deals, total value (largest) and expected revenue. New, Qualified and Proposal have Midnight text. Negotiation uses deep Cerulean `#0C6A8A`, Won uses Midnight and Lost uses dark gray `#4A6672`, all with white text, so the small figures stay readable. The headings are the same in dark mode, except that Won is Sea Mist with Midnight text.
- Each column's Add deal button is directly under its heading, where the new card will appear.
- Cards are white, or dark teal in dark mode, straight on the page background. Each has the deal's name and organization, then its value, with the close date below. A ring at the top right fills to show the probability, with the percentage written inside it. The "Late" label sits beside the value. In windows up to 1360 pixels wide, the name is slightly smaller and the card's sides slightly narrower, so that ordinary words aren't split across lines.
- While a card is dragged, a marker shows where it will land. In dark mode the card turns a lighter teal `#16404F`, so it stands out from the cards under it. The unfilled part of its ring turns `#285567` and its Late label's background `#7A2A4A`, so they stand out too.
