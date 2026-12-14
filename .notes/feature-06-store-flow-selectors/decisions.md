# feature-6: Store and flow selectors — decisions

## 2026-12-14 — Removing the selected step clears the step selection
- **Decision:** `removeStep` resets `selectedStepId` when it removes the selected step; the job stays selected.
- **Why:** The plan's selection rules only cover jobs. A leftover step id would point the inspector at a step that no longer exists.
- **Alternatives considered:** Select a neighbouring step (rejected: the user did not choose it).

## 2026-12-14 — `useFlowGraph` memoizes on separate store fields
- **Decision:** The hook subscribes to each document field and the selection, then derives nodes and edges with `useMemo`.
- **Why:** A Zustand selector that returns a fresh array re-renders on every store read and can loop.
- **Alternatives considered:** `useShallow` over derived arrays (rejected: node objects are new on every call, so shallow comparison never matches).
