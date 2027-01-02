# Review policy

Every change is reviewed against this policy before it merges. The reviewer reports its findings and doesn't change any code.

## Passes

Make a separate pass over every change for each of these:

- **Bugs:** the code does what it's meant to, including when something goes wrong.
- **Security:** no secrets or personal data are exposed, and nobody can do what they shouldn't.
- **Matches spec.md and plan.md:** the change does what those documents say, with nothing missing and nothing extra. The plan is the one in the change's own folder, `docs/changes/<branch name>/`.
- **Described in spec.md:** flag any code that does something `docs/spec.md` doesn't describe.
- **Follows STANDARDS.md:** the change keeps to the coding standards in `docs/STANDARDS.md`.

When a change touches the screens, also check these, because each has been missed more than once:

- **Colors against every surface:** anything that sits on a panel, such as a label or a ring, must also stand out on the other surfaces it can appear on, such as a card being dragged. Work out the contrast in both modes, and add the pair to `frontend/src/theme.test.ts`.
- **The longest text:** try the longest names and figures the spec allows, at 1280 pixels wide.

## Important

An Important finding must be fixed before the change merges. A finding is Important if the change breaks behavior that should work, leaks data or breaks a rule in AGENTS.md.

## Nits

A nit is a small point, such as style or naming, that doesn't block the merge. Report at most five per review.

Breaking a standard in `docs/STANDARDS.md` is a nit, unless it makes the code hard to understand or change. Then it is Important.