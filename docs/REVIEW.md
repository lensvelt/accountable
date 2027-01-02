# Review policy

Every change is reviewed against this policy before it merges. The reviewer reports its findings and doesn't change any code.

## The spec

The spec is `docs/spec.md`, a summary with an index, and the area files in `docs/specs/`, which hold the detail. Read `docs/spec.md`, then every area file the change touches, including any it should have updated but didn't.

## Passes

Make a separate pass over every change for each of these:

- **Bugs:** the code does what it's meant to, including when something goes wrong.
- **Security:** no secrets or personal data are exposed, and nobody can do what they shouldn't.
- **Matches the spec and plan.md:** the change does what `docs/spec.md`, the area files it touches and the plan say, with nothing missing and nothing extra. The plan is the one in the change's own folder, `docs/changes/<branch name>/`.
- **Described in the spec:** flag any code that does something the spec doesn't describe. Flag any area file the change affects but leaves out of date, and `docs/spec.md` if its summary or index no longer matches the area files.
- **Follows STANDARDS.md:** the change keeps to the coding standards in `docs/STANDARDS.md`.

When a change touches settings or how the app starts, also check this, because it has been missed more than once:

- **Settings filled in wrongly:** for each setting, try a secret pasted into the wrong one, and a badly formed value. No secret may reach the screens, an error message or the logs.

When a change touches the screens, also check these, because each has been missed more than once:

- **Colors against every surface:** anything that sits on a panel, such as a label or a ring, must also stand out on the other surfaces it can appear on, such as a card being dragged. Work out the contrast in both modes, and add the pair to `frontend/src/theme.test.ts`.
- **The longest text:** try the longest names and figures the spec allows, at 1280 pixels wide.

## Important

An Important finding must be fixed before the change merges. A finding is Important if the change breaks behavior that should work, leaks data or breaks a rule in AGENTS.md.

## Nits

A nit is a small point, such as style or naming, that doesn't block the merge. Report at most five per review.

Breaking a standard in `docs/STANDARDS.md` is a nit, unless it makes the code hard to understand or change. Then it is Important.