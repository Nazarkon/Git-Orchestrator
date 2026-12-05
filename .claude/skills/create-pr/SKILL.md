---
name: create-pr
description: Create a GitHub pull request titled like "feature-1: Title" or "bugfix-1: Title" (type-number: ticket name), with a brief bulleted description of what was done. Use whenever the user asks to create, open, make, or raise a PR / pull request, or says "push and open a PR", even if they don't mention the title or description format.
---

# Create PR

Open a pull request with a title that matches the ticket and a description that is quick to skim.

## Why this format

Reviewers scan PR lists by title and decide in seconds whether to open one. A short title that mirrors the ticket makes the PR easy to link back to the work. A short bullet list tells the reviewer what changed without making them read the diff first.

## Steps

1. **Gather context**
   - `git branch --show-current`, `git status --short`, `git log main..HEAD --oneline`, `git diff main...HEAD --stat`
   - Base branch is `main` unless the user says otherwise.
   - If there are uncommitted changes, include them: commit them (stage files explicitly) before the changelog and squash steps, since everything ends up in one commit anyway. Never include secrets (`.env`, credentials).

2. **Write the title**
   - Format: `<type>-<number>: <title>`, for example `feature-1: Workflow canvas` or `bugfix-1: Fix edge deletion`.
   - `<type>` is the kind of work, lowercase: `feature`, `bugfix`, `hotfix`, `refactor`, `chore`, `docs`. Infer it from the branch prefix (`feature/…`, `bugfix/…`) or the nature of the changes.
   - `<number>` is the ticket number. Take it from the user if they gave one, otherwise from the branch name (`feature/1-workflow-canvas` or `feature-1-workflow-canvas` gives `feature-1`). If neither has a number, ask the user. Don't invent one.
   - `<title>` is basically the name of the ticket: short, ideally under ~60 characters in total, sentence case, no trailing period, no emoji. Detail belongs in the description.

3. **Write the description**
   - A short bullet list of what was done: 3-6 bullets, one line each, past tense, starting with a verb ("Added…", "Fixed…", "Removed…").
   - Describe outcomes, not file-by-file changes.
   - Use this template and nothing more:

   ```markdown
   ## What was done
   - Added …
   - Fixed …
   - Updated …
   ```

   Add extra sections (screenshots, test plan, notes) only if the user asks for them.

4. **Update the changelog**: follow the `update-changelog` skill for this change and commit `CHANGELOG.md` on the branch, so the entry is part of the PR. Skip it only for types that skill doesn't record (refactor, chore, docs).

5. **Squash, push and create**
   - Squash every commit on the branch into one: `git reset --soft $(git merge-base main HEAD)`, then `git commit -m "<PR title>"`. The squashed commit message is the PR title, with the description bullets as its body.
   - Only squash if the branch has not been pushed yet or is not shared; if it already has an upstream with commits, ask the user before rewriting history and pushing with `--force-with-lease`.
   - Push the branch: `git push -u origin <branch>` (`--force-with-lease` only if the user agreed to rewrite pushed history).
   - Create the PR with `gh pr create --base main --title "<title>" --body "$(cat <<'EOF' ... EOF)"`, using a heredoc so the markdown stays intact.
   - Never merge the PR.

6. **Report back**: give the PR URL, the title used, and the bullets, in a few lines.

## Example

Branch: `feature/1-workflow-canvas`

Title: `feature-1: Workflow canvas`

Description:
```markdown
## What was done
- Added WorkflowCanvas component with draggable nodes
- Connected nodes with editable edges
- Persisted canvas state to local storage
```

Branch: `bugfix/2-edge-deletion` gives the title `bugfix-2: Fix edge deletion`.
