---
name: update-changelog
description: Record a change in CHANGELOG.md, grouped into Features and Bugfixes, with the ticket title, what was done and why. Use whenever a PR is being created, a feature or bugfix is finished, or the user mentions changelog, change log, release notes, or "write down the changes", even if they don't name the file.
---

# Update CHANGELOG

Keep `CHANGELOG.md` at the repo root as a running record of what shipped and why.

## Why this format

Commit messages and PR bodies say what changed. Months later, the thing people actually need is *why*. Every entry therefore carries a reason, and entries are split into Features and Bugfixes so a reader can see new capability and fixed breakage separately.

## File structure

If `CHANGELOG.md` doesn't exist, create it with this skeleton:

```markdown
# Changelog

## Features

## Bugfixes
```

Within each section, entries are newest first (insert directly under the section heading).

## Entry format

Read `references/example.md` before writing an entry. It has a full example file and a weak-vs-good comparison.

- Heading is the PR title (`<type>-<number>: <title>`), so the entry links back to the ticket and PR.
- **What:** one or two short sentences, or a few short bullets if several things changed. Outcomes, not file names.
- **Why:** the motivation: the problem, the user need, or the bug's impact. Take it from the user, the ticket, the commit messages or the PR discussion. If the reason is not knowable from any of these, ask the user in one line instead of inventing one.
- Date is optional. Add `(YYYY-MM-DD)` after the title only if the file already uses dates.

## Steps

1. Determine the title, type and number from the current branch or the PR title (same rules as the `create-pr` skill). `feature` goes under **Features**; `bugfix` and `hotfix` go under **Bugfixes**. Other types (`refactor`, `chore`, `docs`) are not recorded unless the user asks, since they don't change behavior users see.
2. Read the diff against `main` (`git diff main...HEAD --stat`, `git log main..HEAD --oneline`) to write an accurate **What**.
3. Check whether an entry with the same `<type>-<number>` already exists. If so, update it rather than adding a duplicate.
4. Insert the entry under the right section, newest first.
5. Stage `CHANGELOG.md` and include it in the branch's commit. Don't push or commit on your own unless the user asked for that or you are running as part of `create-pr`.
