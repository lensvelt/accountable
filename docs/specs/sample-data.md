# Sample data

See also: [architecture.md](architecture.md) for how the database is created.

## Requirements

- **R49** Created only when the database is new. If someone deletes every record, the app stays empty after a restart.
- **R50** 24 organizations across at least 8 industries, 60 contacts at every status, 70 deals at every stage and 150 activities, not counting stage changes. All are invented, with email addresses and websites under the reserved `example.com` domain.
- **R51** Dates are relative to the day it is created: deals won in each of the last 12 months, including this one even on the 1st; some lost deals; open deals closing over the next 3 months; 4 to 6 late deals; and follow-ups both overdue and due within a week. As the data ages, more deals look late and recent months look empty.
- **R52** Deals' stage histories make sense: a deal in Negotiation has the entries that took it there.
- **R53** `npm run seed` replaces everything with fresh sample data, whether or not the app is running, and says when it has finished.
