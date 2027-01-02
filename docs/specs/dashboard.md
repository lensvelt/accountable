# Dashboard

See also: [deals.md](deals.md) for expected revenue and late deals, [activities.md](activities.md) for follow-ups, and [look-and-feel.md](look-and-feel.md) for colors, formats and the chosen mockup.

## Requirements

"The last 12 months" means this calendar month and the 11 before it. A month with no sales shows as zero. Won deals count in the month of their close date.

- **R41** Headline figures: revenue won this month, deals won this month, open pipeline value, and expected revenue. The first two also show last month's figure for comparison.
- **R42** Line chart: revenue won in each of the last 12 months.
- **R43** Bar chart: number of deals won in each of the last 12 months.
- **R44** Open pipeline: for each open stage, the number of deals, total value and expected revenue.
- **R45** Sales funnel: the value reaching New, Qualified, Proposal, Negotiation and Won. It includes all open deals, and deals closed in the last 12 months. An open deal counts up to its current stage. A won deal counts at every stage. A lost deal counts up to the stage it was lost from: one moved from Won to Lost counts up to Negotiation, and one created as Lost counts at New only.
- **R46** Follow-ups: every one not yet done, with overdue ones first, then upcoming, each by date. Each shows its description, its contact or deal, the organization and its date, and can be marked done there and then.
- **R47** Recent activity: the 10 latest activities and stage changes, each linking to its contact or deal.
- **R48** All figures match the database each time the dashboard is opened, and update when a follow-up is marked done.

## Screen

```
+----------+-----------------------------------------------------------+
| Account- | [ Find an organization, contact or deal ]            (DR) |
| able     | Dashboard                                    Mar 14, 2026 |
|          | 3 follow-ups are overdue and 5 deals are late.            |
|          | [Revenue won] [Deals won] [Open pipeline] [Expected rev.] |
| Dashboard|                                                           |
| Organiz. | [ Revenue won by month          ] [ Follow-ups           ]|
| Contacts | [ line chart                    ] [ overdue, then        ]|
| Deals    |                                   [ upcoming             ]|
| Pipeline | [ Deals won by  ] [ Open        ] [                      ]|
|          | [ month (bars)  ] [ pipeline    ]                         |
|          |                                   [ Recent activity      ]|
|          | [ Sales funnel                  ] [                      ]|
+----------+-----------------------------------------------------------+
```

- Today's date is on the right, level with the title. The top bar above it has the search box and the user menu, drawn as `(DR)`.
- Four panels across the top hold the headline figures, each with a short line of context below it: last month's figure, the number of open deals, or "Value times probability". Each also has a small live graphic: a trend line of 12 months' revenue, mini bars of the last 8 months' deals, the open stages as a split bar, and a ring showing expected revenue as a share of the open pipeline. Figures of $10 million or more are shortened to fit, and the graphics shrink in windows narrower than about 1,540 pixels.
- Below them, the charts take the wider left side. Follow-ups and Recent activity share a 372px column on the right, which ends level with the charts.
- The summary line is built from real figures. With nothing outstanding it says "No overdue follow-ups and no late deals."
- **Revenue won**: the centerpiece, with the 12-month total beside its title. A smooth deep Sea Green curve (`#04775A`) over a Sea Green area that fades towards the bottom. The curve passes through every month's exact figure and never goes beyond the months on either side. The best month is marked with its figure. The current month is dotted, because it isn't finished. A faint dotted line marks the average of the 11 finished months. Plain Sea Green is too faint for a thin line on white, but not on dark teal, so in dark mode the curve is Sea Green `#06D6A0`.
- **Deals won**: rounded Sea Green bars on tracks in the page background color, with the count inside each and the total beside the title. The current month is fainter, and in dark mode its count is white. The month pointed at is deep Sea Green with a white count, or in dark mode light Sea Green `#5FE8C4` with a Midnight count.
- **Open pipeline**: one horizontal bar per open stage, in its stage color. The full bar is total value and the solid part is expected revenue, with both figures written above it.
- **Sales funnel**: one flowing shape that narrows from New on the left to Won on the right, in stage colors. Negotiation uses deep Cerulean so its white figures are readable. Won's figures are white, or Midnight in dark mode. The gaps between stages are the panel's color. Each stage shows its name, its value, its share of the value at New, and the share that moved on to the next stage. Won shows the number of deals instead of a share moved on. Figures that don't fit inside a stage go above it.
- Pointing at a month highlights it in both the revenue and deals won charts, and a small card shows the month, revenue, number of deals and the change from the month before. Pointing at a stage in the funnel or the open pipeline fades the others and shows its exact figures.
- The revenue chart can be read with the left and right arrow keys, and Home and End. Each chart also has a text version for screen readers.
- The Follow-ups and Recent activity panels each scroll inside themselves when the list is long.
