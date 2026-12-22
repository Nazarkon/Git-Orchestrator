---
status: current
mode: current
updated_at: "2026-12-22"
reflects_commit: "8e09eca"
---

# Architecture map — Git-Orchestrator

> The **current** architecture, produced by `map-architecture`. Refresh with `/sdlc:map-architecture` when the repo drifts past `reflects_commit`. Anchors were taken from an explorer scan at 8e09eca; line numbers can shift.

## Stack

- Language / runtime: TypeScript ~5.9.3 (strict), React ^19.3.1, browser-only SPA (`package.json`, `src/main.tsx:6-10`).
- Frameworks / libs: Vite ^8.4, `@xyflow/react` ^13.1, Zustand ^5.1, `yaml` ^2.9, Tailwind ^4.3 (`@tailwindcss/vite`), shadcn ^4.24 on `@base-ui/react`, lucide-react, sonner.
- Build / test / lint (`package.json` scripts, pnpm): `pnpm dev`, `pnpm build` (`tsc -b && vite build`), `pnpm typecheck`, `pnpm lint` (`eslint .`), `pnpm test` (`vitest run`), `pnpm format:check`. Full gate: `pnpm typecheck && pnpm lint && pnpm test && pnpm build`.
- Tests: Vitest + jsdom + Testing Library, `tests/**/*.test.{ts,tsx}`, setup `tests/setup.ts` (`vite.config.ts`). Path alias `@` → `src`.

## C4 — system as it is

```mermaid
C4Container
    title Current containers - Git-Orchestrator
    Person(user, "Workflow author", "Designs GitHub Actions workflows")
    Container(canvas, "Canvas", "React + @xyflow/react", "Nodes, edges, drag/connect, add/remove")
    Container(inspector, "Inspector", "React + shadcn/ui", "Forms for trigger, job, step")
    Container(domain, "Workflow domain", "TypeScript pure functions", "graph ops, validation, selectors, graphToYaml")
    ContainerDb(store, "useWorkflowStore", "Zustand, in-memory", "WorkflowDoc plus selection state")
    Rel(user, canvas, "Draws graph")
    Rel(user, inspector, "Edits properties")
    Rel(canvas, store, "Calls actions, reads selectors")
    Rel(inspector, store, "Calls actions, reads selectors")
    Rel(store, domain, "Delegates doc transforms")
```

## Module inventory

| Module | Path | Layers | Wired at | Responsibility |
|---|---|---|---|---|
| App shell | `src/App.tsx` | composition | `src/main.tsx:6-10`, `src/App.tsx:5-18` | Canvas left, `<aside aria-label="Inspector">` right (w-96), Toaster |
| Canvas | `src/canvas/` | UI + handlers (`WorkflowCanvas`, `JobNode`, `TriggerNode`, `AddNodeToolbar`, `useCanvasHandlers`) | `src/canvas/WorkflowCanvas.tsx:11-21` | React Flow rendering and mouse/keyboard interaction |
| Inspector | `src/inspector/` | UI forms (`PropertyInspector`, `JobForm`, `StepForm`, `TriggerForm`, `KeyValueEditor`, `Field`, `parseList`) | `src/inspector/PropertyInspector.tsx:31-40` | Selection-driven property editing |
| Workflow | `src/workflow/` | by file role: `types.ts`, `graph.ts`, `validation.ts`, `graphToYaml.ts`, `selectors.ts`, `useWorkflowStore.ts`, `sample.ts` | `src/workflow/useWorkflowStore.ts:35` | Domain model, pure transforms, store, YAML serialization |
| UI primitives | `src/components/ui/` | shadcn | n/a | badge, button, card, checkbox, input, label, select, sonner, tabs, textarea |
| Lib | `src/lib/utils.ts` | util | n/a | `cn` re-export |

## Conventions (cited — the rules a new feature must match)

- **Module wiring / registration:** feature folder per concern under `src/`, no per-module layer dirs; layering is by file role in `src/workflow/`. Components read via `useWorkflowStore((s) => s.x)` (`src/inspector/PropertyInspector.tsx:32-34`) and write via `useWorkflowStore.getState().action()` (`PropertyInspector.tsx:19`, `src/canvas/useCanvasHandlers.ts:45,62`).
- **Domain logic:** pure functions take a `WorkflowDoc` and return a new doc or an `OpResult` (`src/workflow/graph.ts:35-54` `addJob`, `:94-103` `addStep`; `OpResult` at `src/workflow/types.ts:51`). Store wraps them with `apply(fn)` / `commit(result)` (`useWorkflowStore.ts:36-43`).
- **Error handling:** result unions, not throws. `ActionResult = {ok:true} | {ok:false; error:string}` (`useWorkflowStore.ts:6`); validators return `string | null` (`src/workflow/validation.ts:6-13`); inline errors via `ErrorText` (`src/inspector/JobForm.tsx:9,43`); toasts via sonner (`src/App.tsx:15`).
- **IDs:** jobs are user-keyed strings `job_N` (`graph.ts:36-38`, `JOB_ID_PATTERN` `validation.ts:3`); steps use `crypto.randomUUID()` (`graph.ts:22`); trigger node id `'$trigger'` (`types.ts:2`).
- **Persistence / DB access:** none; in-memory only (`useWorkflowStore.ts:35,46`).
- **Migrations:** none (no database).
- **Tests:** Vitest in `tests/` mirroring `src/` (`tests/canvas`, `tests/inspector`, `tests/workflow`, `tests/schema`); YAML output validated against the GitHub workflow JSON schema with Ajv plus snapshots (`tests/workflow/graphToYaml.test.ts:1-8`, `tests/workflow/__snapshots__`); UI tests reset state with `resetToSample` (`tests/canvas/app.test.tsx:10-12`).
- **Inter-module communication:** direct calls through the shared store; `useWorkflowStore.subscribe((state, previous) => …)` (`useCanvasHandlers.ts:23-27`); hook `useFlowGraph()` (`selectors.ts:59`). No event bus. Inspector forms are keyed by selection so drafts reset (`PropertyInspector.tsx:30,40`).
- **UI / styling:** Tailwind utilities + shadcn components + cva variants (`src/components/ui/button.tsx:5-30`) — see §Frontend.
- **Lint:** typescript-eslint recommended, react-hooks, react-refresh (warn; off for `src/components/ui/**`), prettier last (`eslint.config.js`). `no-restricted-imports` enforces context boundaries (rules in `ARCHITECTURE.md`, tests in `tests/architecture/`).

## Datastores

| Store | Engine | Accessed via | Notes |
|---|---|---|---|
| Workflow doc + selection | Zustand, in-memory | `useWorkflowStore` (`src/workflow/useWorkflowStore.ts:35`) | Persisted-shape fields: name, trigger, jobs, layout (`getDoc`, `:29-31`). Selection (`selectedNodeId`, `selectedStepId`, `:8-9`) lives in the same store. Initial state `sampleWorkflow()` (`:46`). Lost on reload. |

## Frontend / UI foundation

- **Component library / design system:** shadcn/ui, style `base-nova`, neutral base, CSS variables, lucide icons, on Base UI (`components.json`, `src/components/ui/button.tsx:1`). Aliases `@/components`, `@/components/ui`, `@/lib`.
- **Design tokens:** `src/index.css` — Tailwind + shadcn imports and Geist font (`:1-4,10`), `@theme inline` mapping `--color-*` (`:8-49`), `:root` OKLCH tokens (`:51-84`, `--radius` 0.625rem `:75`), `.dark` overrides (`:86+`).
- **Styling approach:** Tailwind utility classes; variants via `class-variance-authority`; class merging with `cn()` (`src/lib/utils.ts:1`). Do not introduce a second styling system.
- **Shared primitives:** badge, button (default/outline/secondary/ghost/destructive/link; sizes default/xs/sm/lg/icon), card, checkbox, input, label, select, sonner, tabs, textarea — `src/components/ui/`. Form helper `Field` (`src/inspector/Field.tsx`).
- **State / data-fetching:** Zustand only; no server cache or fetching.
- **Closest UI precedent:** `src/components/ui/card.tsx:4-12` (function component, `data-slot`, `cn(className)`, size variant); screen-level: `src/inspector/JobForm.tsx`.

## Where things live / closest precedents

- A new canvas feature → `src/canvas/`, modelled on `WorkflowCanvas.tsx:11-21` + `useCanvasHandlers.ts` (handlers call store actions, e.g. `addDependency` at `:81` returning `ActionResult`).
- A new inspector panel/form → `src/inspector/`, modelled on `JobForm.tsx` + `Field.tsx`, dispatched from `PropertyInspector.tsx:31-40`.
- New workflow behaviour → pure function in `src/workflow/graph.ts` returning `OpResult`, exposed as an action in `useWorkflowStore.ts`, tests in `tests/workflow/`.
- YAML output changes → `src/workflow/graphToYaml.ts`: `toWorkflowObject` (`:48`) → `graphToYaml` (`:56-58`); helpers `filled`/`compact` (`:5-9`) drop empty values; `toStepObject` (`:25-35`) keeps `run`/`uses` even when empty. Verify against the schema test.
- A new screen/UI component → compose `src/components/ui/*`, modelled on `card.tsx`.

## Constraints & known tech-debt

- New persisted doc fields must be added to `getDoc` (`useWorkflowStore.ts:29-31`) or `apply`/`commit` will not carry them.
- Store interface is one flat object; growth here couples all features.
- No persistence: save/load/import starts from zero. YAML generation is not yet wired into the UI (only tests call `graphToYaml`; preview/copy/download are planned, per `docs/bc-map.md`).
- No ID convention beyond job slugs and step UUIDs; a new entity type needs a decision.
- Canvas node/edge construction lives in `src/workflow/selectors.ts` while `TRIGGER_NODE_ID`/`layout` are in `types.ts` — Canvas concerns leak into the workflow module (see `docs/bc-map.md` §1).
- `docs/` is gitignored except `bc-map.md` and this map.

## Reconciliation with the authored architecture doc

No `docs/architecture.md`. Reconciled with root `AGENTS.md` (stack, workflow rules) and `docs/bc-map.md` (2026-12-16: two bounded contexts, Workflow Authoring core and Canvas; no event bus; `ElementSelected` left in the store). No drift found. The map does not restate the bc-map's event list.
