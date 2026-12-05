---
name: record-decisions
description: Write down the decisions made while working on a ticket into a markdown file under .notes/<type>-<NN>-<title>/. Use whenever a design or technical decision is made or agreed during a feature or bugfix, when the user says "note this", "write down the decision", "remember why we chose X", or when finishing a ticket and the decisions should be preserved, even if they don't mention the .notes folder.
---

# Record decisions

Save the decisions made on a ticket into `.notes/`, one folder per ticket.

## Why this exists

Decisions live in chat and disappear. The changelog says what shipped and why in one line; the decision note keeps the detail: what was chosen, what was rejected, and the reasoning. That is what a future reader needs when they ask "why did we do it this way?".

## Where files go

```
.notes/<type>-<NN>-<title-slug>/decisions.md
```

- `<type>`: `feature`, `bugfix`, `hotfix`, etc. Same type as the PR title.
- `<NN>`: the ticket number, zero-padded to two digits (`1` becomes `01`). Note that PR titles use the unpadded form (`feature-1`), but folders are padded so they sort correctly.
- `<title-slug>`: the ticket title in lowercase kebab-case (`Workflow canvas` becomes `workflow-canvas`).
- Example: `.notes/feature-01-workflow-canvas/decisions.md`

Determine type, number and title from the user, the current branch, or the PR title (same rules as the `create-pr` skill). If the number is unknown, ask. Don't invent one.

If the folder already exists, append to the existing `decisions.md` rather than creating a second file. If the user asks for a different topic file (for example `api.md`), use that name in the same folder.

## What to write

One entry per decision. Read `references/example.md` before writing the first one. Each entry has:

- **Decision:** what was chosen, in one sentence.
- **Why:** the reasoning and constraints behind it.
- **Alternatives considered:** what was rejected and why. Skip this line if there were none.

Only record real decisions: choices where another reasonable option existed. Don't log routine implementation steps. Take the content from the conversation and the diff. If the reason for a decision isn't known, ask in one line instead of guessing.

## Steps

1. Work out the folder name as above.
2. Create the folder and `decisions.md` if missing, using the header in the example.
3. Append the new decisions, newest at the bottom, each with the date (`YYYY-MM-DD`).
4. Tell the user the file path and list the decisions recorded.
