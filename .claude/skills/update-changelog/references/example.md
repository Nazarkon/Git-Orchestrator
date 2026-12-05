# CHANGELOG example

A complete `CHANGELOG.md` showing the expected structure and tone. Copy the shape, not the content.

```markdown
# Changelog

## Features

### feature-3: Workflow run history
- **What:** Added a run history panel listing past runs with status and duration.
- **Why:** Users could not tell whether a previous run succeeded without re-running the workflow.

### feature-1: Workflow canvas
- **What:** Added WorkflowCanvas with draggable nodes and editable edges. Canvas state is saved to local storage.
- **Why:** Users had no visual way to build a workflow, only a JSON editor.

## Bugfixes

### bugfix-2: Fix edge deletion
- **What:** Deleting a node now also removes the edges attached to it.
- **Why:** Orphaned edges stayed on the canvas and crashed the workflow on save.
```

## Rules the example shows

- Two sections only, **Features** and **Bugfixes**, in that order.
- Newest entry first inside each section (`feature-3` above `feature-1`).
- Heading is the PR title: `<type>-<number>: <title>`.
- **What** is the outcome in one or two short sentences, not a list of files.
- **Why** is the problem or user need. For bugfixes, state the impact of the bug.

## Weak vs. good entries

| Weak | Good |
|------|------|
| **What:** Changed Canvas.tsx and edges.ts | **What:** Deleting a node now also removes its edges. |
| **Why:** Needed fix | **Why:** Orphaned edges crashed the workflow on save. |
