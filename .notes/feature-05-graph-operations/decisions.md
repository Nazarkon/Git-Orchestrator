# feature-5: Graph operations — decisions

## 2026-12-05 — Switching a step to its current kind does nothing
- **Decision:** `setStepKind` returns the step unchanged when the requested kind equals the current kind.
- **Why:** The plan says the command field is reset to `''` on a kind switch. Applying that to a same-kind switch would wipe what the user typed when they re-select "run" in the inspector, for no benefit.
- **Alternatives considered:** Always reset the command field, as the plan literally reads (rejected: silent data loss on a no-op action).

## 2026-12-05 — Operations on an unknown job leave the doc unchanged
- **Decision:** Ops that target a missing job id return the doc as is. The ops that return an `OpResult` (`renameJob`, `removeStep`, `addDependency`) report `'Unknown job'`.
- **Why:** The plan only specified `'Unknown job'` for `addDependency`. A stale id from the UI (for example right after a delete) should not throw and crash a React event handler. The fallible ops report it so the UI can show a message.
- **Alternatives considered:** Throw an error (rejected: a stale click would crash the app); return `OpResult` from every op (rejected: the store would have to handle errors for ops that cannot otherwise fail).

## 2026-12-05 — Out-of-range `moveStep` is a no-op
- **Decision:** `moveStep` returns the job unchanged when `from` or `to` is outside the step list, or when they are equal.
- **Why:** A drag-and-drop handler can fire with a stale index. Ignoring it is safer than `splice` quirks, where a negative index counts from the end and silently reorders the wrong step.
- **Alternatives considered:** Clamp the indexes (rejected: it would move a step to a place the user did not choose).
