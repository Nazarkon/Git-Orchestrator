# feature-4: Workflow types and validation — decisions

## 2026-12-05 — Ticket number 4 for plan Task 2
- **Decision:** Plan Task 2 (types, validation, sample data) ships as ticket 4 on `feature/4-workflow-types-validation`.
- **Why:** Tickets 2 (CLAUDE.md heuristics) and 3 (CI gate) were non-plan tickets that already took those numbers, so ticket numbers no longer match plan task numbers.
- **Alternatives considered:** `feature/2-...` to match the plan's Task 2 (rejected: number 2 is already used by another branch).

## 2026-12-05 — Steps carry an internal `kind` discriminant
- **Decision:** `Step` is a union of `RunStep` and `UsesStep`, each tagged with `kind: 'run' | 'uses'`. The tag is never serialized to YAML.
- **Why:** The rule "a step is either `run` or `uses`, never both" is then enforced by the type system, and code can narrow on `kind` instead of checking which optional field is set. The plan adds it on top of spec §3a for this reason.

## 2026-12-05 — A trigger event counts as enabled by presence, except `workflowDispatch`
- **Decision:** `hasAnyEvent` is true when `push` or `pullRequest` is defined (even as `{}`), when `workflowDispatch === true`, or when `schedule` is non-empty. `workflowDispatch: false` and `schedule: []` count as no event.
- **Why:** `push: {}` means "on every push" and is a valid configuration, while a boolean `false` or an empty list means the event is off. GitHub rejects `on: {}`, so the last event must not be removable.

## 2026-12-05 — Cycle check walks `needs` from the new dependency
- **Decision:** `wouldCreateCycle(jobs, jobId, dependsOn)` returns true if the ids are equal or `jobId` is reachable from `dependsOn` by following `needs`. It uses an iterative DFS with a visited set.
- **Why:** Adding "`jobId` needs `dependsOn`" only closes a loop if `dependsOn` already depends on `jobId`, directly or transitively. The visited set keeps it terminating even on a malformed graph, and `jobs[current]?.needs ?? []` tolerates a missing job id.
