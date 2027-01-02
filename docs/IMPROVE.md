# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change: the review's findings, what the person corrected and what the checks caught.
2. Compare each mistake with "Seen once" below, the review in `docs/STATUS.md` and the brand skill's `learnings.md`. If it's new, add it to "Seen once". For a mistake that has happened twice, take it off that list and add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead.
3. Remove anything out of date, here and in AGENTS.md, `docs/STATUS.md`, `docs/REVIEW.md` and the brand skill.
4. Improve this file, so that the next round makes a better change. Keep this as the last step.

## Seen once

- **Dark mode:** `npm run check` was left running in the background when Claude Code finished its turn. The hook then started `npm run check:quick`, and the two clashed over the coverage folder. Waiting for the check before finishing the turn avoids it.
- **Dark mode:** the browser tests were split between five copies of the app instead of three. One timed out, and it was no faster.
- **Multi-user:** `npm run check` was the first to run the accessibility tests on a new button, and nearly every page failed over it. Run `accessibility.spec.ts` as soon as something new appears on every page.
- **Multi-user:** libraries were added while the app was open in another terminal, and Windows stopped the install halfway. Ask for the app to be closed before adding a library.
