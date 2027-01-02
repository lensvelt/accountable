# Improve the harness

Run this at Deploy, after the review fixes and before the merge. Let any check that is running finish first.

1. Look at what went wrong on this change: the review's findings, what the person corrected and what the checks caught. Record any finding that isn't fixed in `docs/STATUS.md`.
2. Compare each mistake with "Seen once" below, the review in `docs/STATUS.md` and the brand skill's `learnings.md`. If it's new, add it to "Seen once". For a mistake that has happened twice, take it off that list and add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead.
3. Remove anything out of date, here and in AGENTS.md, `docs/STATUS.md`, `docs/REVIEW.md` and the brand skill.
4. Improve this file, so that the next round makes a better change. Keep this as the last step.

## Seen once

- **Dark mode:** the browser tests were split between five copies of the app instead of three. One timed out, and it was no faster.
- **Multi-user:** `npm run check` was the first to run the accessibility tests on a new button, and nearly every page failed over it. Run `accessibility.spec.ts` as soon as something new appears on every page.
- **Multi-user:** libraries were added while the app was open in another terminal, and Windows stopped the install halfway. Ask for the app to be closed before adding a library.
- **Multi-user:** `npm run check` ran with under 1 GB of memory free. Seven screen tests and three browser tests failed waiting for things to appear, though the screen tests passed on their own. When unrelated tests all fail by waiting, look at the free memory before the code.
- **Multi-user:** stopping `npm run check` halfway left one of its test servers running. Look for leftovers before starting it again.
- **Multi-user:** the plan chose a sort order that puts accented names after Z, while the spec says alphabetical. When a plan settles what the spec leaves open, put it in the spec too.
- **Multi-user:** the code that fetches the sign-in keys handled a failed connection, but not a reply cut off halfway. Test both for anything fetched from another service.
