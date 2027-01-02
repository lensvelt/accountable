# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

Read `docs/spec.md` first. It is a short summary of the whole product as it stands today, with an index of the area files in `docs/specs/`, which hold the detail. Then read only the area files the current change touches. Together they are the spec, the authority on what the product does.

Keep the spec up to date in the same change: update every area file the change affects, and `docs/spec.md` too if its summary or index is no longer right.

- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far, and how to run the app
- `docs/STANDARDS.md`: the coding standards to follow when writing or changing code
- `docs/REVIEW.md`: the policy every change is reviewed against
- `docs/changes/<branch name>/`: one folder for each change, with its `intent.md` (what the change is for) and `plan.md` (how to build it)

Read only the current change's folder, the one named after the current git branch. The others are history: they can be out of date, so don't read them or build from them.

Update `docs/STATUS.md` when you finish a piece of work

At Deploy, after the review fixes and before the merge, follow `docs/IMPROVE.md`

## Checks

Run `npm run check` from the project root before calling any work finished. It checks the formatting, the code's quality, the types and for secrets, then runs `npm test`: the unit tests (server and screens), which must cover at least 80% of the lines in each, and the end-to-end tests in a browser. It fails if any of them fail. It takes about five minutes, needs Google Chrome, and uses its own ports and databases, so the app can stay open. Don't change anything in the app while it runs: one test fails if the real database changes.

Wait for it to finish before ending your turn. A hook can start `npm run check:quick` when a turn ends, and the two clash.

- `npm run check:quick` leaves out the end-to-end tests. Use it while you work.
- `npm run format` fixes the formatting.

Fix whatever fails. Don't weaken or switch off a rule, skip a test, or run it again hoping it passes. If a rule doesn't suit the project, ask first.
