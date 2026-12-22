# Architecture

Full map: [docs/architecture-map.md](docs/architecture-map.md). Contexts and vocabulary: [docs/bc-map.md](docs/bc-map.md).

## Style

Browser-only React SPA, no backend. One folder per concern under `src/`, no `domain/app/infra` layers.

## Contexts

| Context                   | Folders                           | Owns                                              |
| :------------------------ | :-------------------------------- | :------------------------------------------------ |
| Workflow Authoring (core) | `src/workflow/`, `src/inspector/` | Workflow rules, state, YAML output, edit forms    |
| Canvas                    | `src/canvas/`                     | Drawing the graph, mouse and keyboard interaction |

`src/App.tsx` composes both. `src/components/ui/` and `src/lib/` are shared and hold no business logic.

## Dependency rule

Canvas depends on Workflow Authoring, never the reverse. `make lint` enforces:

- `src/workflow/` imports no `canvas`, `inspector`, `components` or `@xyflow/*`.
- `src/inspector/` imports no `canvas` or `@xyflow/*`.
- `src/canvas/` imports no `inspector`.

Known exception: `src/workflow/selectors.ts` imports `@xyflow/react` types. It should move to `src/canvas/`.

## Where logic lives

- Rules and validation: `src/workflow/graph.ts`, `validation.ts` (pure functions, result objects, no throws).
- State and commands: `src/workflow/useWorkflowStore.ts`.
- YAML output: `src/workflow/graphToYaml.ts`.
- Forms: `src/inspector/`. They check input only; domain rules stay in `src/workflow/`.
- Canvas handlers call store actions; they do not decide whether an action is valid.

## Events

There is no event bus. Authoring changes the Zustand store (jobs, steps, dependencies, trigger) and Canvas reacts by reading it, through `useFlowGraph` or `useWorkflowStore`. Canvas sends commands back by calling store actions.
