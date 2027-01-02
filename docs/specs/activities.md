# Activities and timelines

See also: [records.md](records.md) for an activity's fields, the pages timelines appear on and deleting, [dashboard.md](dashboard.md) for the Follow-ups and Recent activity panels, and [sign-in.md](sign-in.md) for who added an entry.

## Requirements

- **R34** An activity belongs to exactly one contact or one deal. It is logged from that record's page, where the form is ready to type in without opening anything else.
- **R35** Timelines run newest first, by when each thing happened. Entries from the same moment show the latest added first.
- **R36** A deal's timeline shows its activities and stage changes. A contact's timeline shows their own activities plus those of every deal where they are currently the main contact, each naming and linking to its deal. If the main contact changes, the deal's entries move to the new contact's timeline.
- **R37** Activities can be edited and deleted from any timeline they appear in. Deleting asks first.
- **R38** Each change of stage adds an entry such as "Moved from Proposal to Negotiation". These entries are history the app writes itself, so they can't be edited or deleted by hand. Each shows who moved the deal.
- **R39** A follow-up is an activity with a follow-up date that isn't marked done. It is overdue if its date is before today, and otherwise upcoming. It can be marked done, or not done, from the timeline. Removing the follow-up date also clears the done mark.

## Form

The form for logging an activity is always open on the contact's or deal's page, not in a dialog. Editing an activity uses a dialog.
