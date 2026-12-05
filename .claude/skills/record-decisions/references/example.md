# decisions.md example

Path: `.notes/feature-01-workflow-canvas/decisions.md`

```markdown
# feature-1: Workflow canvas — decisions

## 2026-12-05 — Store canvas state in local storage
- **Decision:** Persist canvas state in the browser's local storage.
- **Why:** The project is a solo pet project with no backend yet, so local storage is the simplest option that survives a refresh.
- **Alternatives considered:** A backend API (rejected: no server to host it); IndexedDB (rejected: overkill for the data size).

## 2026-12-05 — Edges are deleted together with their node
- **Decision:** Removing a node also removes all edges attached to it.
- **Why:** Orphaned edges pointed to nothing and crashed the workflow on save.
```

## Rules the example shows

- Folder is `<type>-<NN>-<slug>`, with a zero-padded number.
- Title line repeats the PR title; entries are `## <date> — <short decision name>`.
- Entries go oldest to newest, so the file reads as a timeline.
- Every entry has **Decision** and **Why**; **Alternatives considered** only when there were real alternatives.
- Reasons are specific to the project's constraints, not generic ("it's better").
