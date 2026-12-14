# feature-7: Canvas — decisions

## 2026-12-15 — Canvas events live in `useCanvasHandlers`
- **Decision:** React Flow handlers and canvas-only state sit in a hook, separate from the `WorkflowCanvas` component.
- **Why:** The handlers can be tested without pointer events, which jsdom cannot reproduce faithfully.

## 2026-12-15 — Measured node sizes are kept in local state
- **Decision:** `dimensions` changes are stored in the hook and merged into the derived nodes, never into the document.
- **Why:** The graph is derived from the document; dropping the sizes would reset `measured` and make React Flow measure the nodes again.
- **Alternatives considered:** Ignoring `dimensions` changes (rejected for the reason above).

## 2026-12-15 — A node and an edge are never selected together
- **Decision:** Selecting a node clears the edge selection, and selecting an edge clears the node selection.
- **Why:** With both selected, `Delete` would remove both.
- **Alternatives considered:** Only hiding the edge selection while a node is selected (rejected: the selection came back after a click on the canvas).

## 2026-12-15 — Both `Backspace` and `Delete` remove the selection
- **Decision:** `deleteKeyCode` is set to `['Backspace', 'Delete']`.
- **Why:** The React Flow default is `Backspace` only, while the Task 5 visual check uses `Delete`.

## 2026-12-15 — Change handlers accept `Iterable`
- **Decision:** `onNodesChange` and `onEdgesChange` take an `Iterable` of changes.
- **Why:** The installed `@xyflow/react` 13.1.0 passes a changeset object rather than an array; the plan was written for v12.
