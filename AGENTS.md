# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Git-Orchestrator is a solo pet project. Its core feature, WorkflowCanvas, is a visual canvas plus property inspector for designing GitHub Actions workflows with a live YAML preview. Current goal: read-only MVP (graph → YAML).

Spec: `docs/specs/workflow-canvas-spec.md`. Plan: `docs/superpowers/plans/2026-12-05-workflow-canvas-mvp.md`. (`docs/` is gitignored.)

## Tools

pnpm, Vite, React, TypeScript (strict), Tailwind, shadcn/ui, `@xyflow/react`, Zustand, `yaml`, Monaco, ESLint + Prettier, Vitest + Testing Library. Exact versions live in `package.json`.

## Commands

- Scripts live in `package.json`: read it for exact command names rather than trusting this file. Reason: this list goes stale; `package.json` can't.
- Full gate: `pnpm typecheck && pnpm lint && pnpm test && pnpm build`. After each change run the checks that cover what you touched; run the full gate before a commit that closes a task. Reason: the gate is the contract, but running it on every small edit wastes minutes.
- To run one test, pass its path to vitest: `pnpm exec vitest run <path>`.
- `pnpm` is in `sandbox.excludedCommands` (`.claude/settings.json`), so it already runs outside the sandbox: no manual retry needed. Reason: it needs its global store and network access.

## Workflow

- Work from the active plan in `docs/superpowers/plans/` when one exists, task by task in order (later tasks depend on earlier ones). Otherwise agree the scope with the user first.
- Branch per ticket: `feature/<n>-<slug>` or `bugfix/<n>-<slug>`. For work without a ticket, ask for a name instead of inventing a number. No worktrees.
- Commit each task with the message the plan gives. Stage files explicitly.
- Every change ships with tests for its main behaviour and its edge cases. Reason: CI only proves tests pass, not that they exist.
- When a ticket is done: `/record-decisions`, then `/create-pr` (title like `feature-1: Title`). `/create-pr` runs the `update-changelog` step itself.
- Only push through `/create-pr`, which squashes the branch into one commit, pushes it and opens the PR. Never push otherwise, and never merge.

## Architecture

@ARCHITECTURE.md

Two bounded contexts: Workflow Authoring (`src/workflow/`, `src/inspector/`) and Canvas (`src/canvas/`).

| Folder | May import | Must not import |
| :--- | :--- | :--- |
| `src/workflow/` | itself, third-party libraries | `canvas`, `inspector`, `components`, `@xyflow/*` (only exception: `selectors.ts` may import `@xyflow/*`) |
| `src/inspector/` | `workflow`, `components`, `lib` | `canvas`, `@xyflow/*` |
| `src/canvas/` | `workflow`, `components`, `lib`, `@xyflow/*` | `inspector` |

`make lint` (`pnpm lint`) enforces the "must not" column; `tests/architecture/` tests the rules. Change the rules, the tests and `ARCHITECTURE.md` together.

## Documents

- `SPEC.md`: goals, non-goals, decisions, acceptance criteria.
- `ARCHITECTURE.md`: style, dependency rule, where logic lives.
- `docs/architecture-map.md`: full map of the current code.
- `docs/bc-map.md`: events, contexts, vocabulary.
- `docs/specs/workflow-canvas-spec.md` and `docs/superpowers/plans/`: feature spec and plans (local only).
- `docs/adr/`: architecture decision records (none yet). Ticket decisions are in `.notes/`.
