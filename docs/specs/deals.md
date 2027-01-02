# Deal rules

See also: [records.md](records.md) for a deal's fields, form, page and deletion, [tables.md](tables.md) for the Deals table, and [pipeline.md](pipeline.md) for the board.

## Requirements

- **R17** Stages and their usual probabilities:

| New | Qualified | Proposal | Negotiation | Won | Lost |
|---|---|---|---|---|---|
| 10% | 25% | 50% | 75% | 100% | 0% |

- **R18** New, Qualified, Proposal and Negotiation are the open stages. Won and Lost are closed.
- **R19** When a deal changes stage, by dragging or through the form, its probability becomes the new stage's usual figure. In the form, the new probability and close date show straight away, and the salesperson can change them before saving.
- **R20** A probability set by hand is kept until the stage next changes. Won is always 100% and Lost always 0%.
- **R21** Moving to Won or Lost sets the close date to today. It can be edited afterwards, but while the deal is closed it can't be blank or in the future. In the form, a date chosen along with the new stage is used instead of today.
- **R22** Moving from Won or Lost to an open stage clears the close date, unless a new one is chosen in the same form. Keeping the old date would make the deal look late from the next day.
- **R23** A deal created directly as Won or Lost follows R20 and R21. Creating a deal doesn't write a stage-change entry.
- **R24** A deal is late when it is open and its close date is before today. A deal due today isn't late.
- **R25** Expected revenue is value times probability, added up over the open deals. Totals are worked out exactly and rounded to the nearest dollar only when shown.
- **R26** A deal whose organization was deleted can still be edited and moved with its organization blank. Otherwise, a deal's organization can be changed but not removed.
