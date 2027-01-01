# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

Read `docs/spec.md` first. It describes the whole product as it stands today, and it is the authority on what the product does.

- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far, and how to run the app
- `docs/STANDARDS.md`: the coding standards to follow when writing or changing code
- `docs/REVIEW.md`: the policy every change is reviewed against
- `docs/changes/<branch name>/`: one folder for each change, with its `intent.md` (what the change is for) and `plan.md` (how to build it)

Read only the current change's folder, the one named after the current git branch. The others are history: they can be out of date, so don't read them or build from them.

Update `docs/STATUS.md` when you finish a piece of work

## Tests

Run `npm test` from the project root before calling any work finished. It runs all the unit tests (server and screens), a check of the types, and the end-to-end tests in a browser, and it fails if any of them fail. It takes about four minutes, needs Google Chrome, and uses its own ports and databases, so the app can stay open. Fix whatever fails; don't skip a test or run it again hoping it passes.
