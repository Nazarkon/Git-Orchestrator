# Changelog

## Features

### feature-10: Architecture scaffold

- **What:** Added the architecture, spec and agent instruction documents and the context maps, a Makefile, and a lint rule with tests that blocks forbidden imports between Workflow Authoring and Canvas.
- **Why:** Later features are built in separate agent sessions, which need the boundaries written down and checked automatically.

### feature-9: YAML generation

- **What:** Added the conversion from the workflow graph to GitHub Actions YAML, leaving canvas-only data out. Tests check the output against the SchemaStore workflow schema and that tricky strings survive unchanged.
- **Why:** YAML is the product of the editor, and the preview and export built next need output GitHub will accept.

### feature-8: Inspector

- **What:** Added the property inspector for the workflow name, the trigger, jobs and steps. Edits show up on the canvas immediately, and renaming a job rewrites the `needs` that point to it.
- **Why:** The canvas could only create and connect jobs; commands, runners and triggers had to be editable before the YAML preview can be useful.

### feature-7: Canvas

- **What:** Added the workflow canvas with a trigger node, job nodes and a toolbar to add jobs and fit the view. Jobs can be connected, moved, selected and deleted, replacing the Vite template screen.
- **Why:** The workflow needs to be designed visually, as a graph that stays derived from the shared document, before the inspector and the YAML preview are built on top of it.

### feature-6: Store and flow selectors

- **What:** Added the Zustand store that holds the workflow and the current selection, and the selectors that turn it into React Flow nodes and edges, including the derived trigger arrows. Covered both with tests.
- **Why:** The canvas and the inspector need one shared state that applies the workflow rules, so an edit in one shows up in the other.

### feature-5: Graph operations

- **What:** Added the pure functions that edit a workflow: add, remove and rename jobs, add, edit, reorder and remove steps, add and remove `needs` dependencies, change the trigger and move nodes. Covered them with tests, including that inputs are never mutated.
- **Why:** The store and the inspector need one place that enforces the workflow rules, so the UI cannot produce a workflow GitHub would reject. A job always keeps one step, the trigger always keeps one event, and `needs` can never form a cycle. Renaming a job keeps `needs` and layout in sync.

### feature-4: Workflow types and validation

- **What:** Added the workflow graph types (steps are either `run` or `uses`), validation for job ids, trigger events and `needs` cycles, and a sample workflow. Covered the validation with tests.
- **Why:** The graph-to-YAML conversion and the property inspector need one typed model and shared rules that reject workflows GitHub would refuse, such as `on: {}`, duplicate job ids or circular `needs`.

### feature-3: CI gate

- **What:** Added a `Quality gate` GitHub Actions workflow that runs Typecheck, Lint, Format, Test and Build in parallel on every pull request and on pushes to `main`, plus a single `All checks passed` check to require on `main`. Added a read-only `format:check` script and pinned Node and pnpm in the repo.
- **Why:** The gate only ran on the author's machine, where a reused `node_modules` and build cache can hide a stale lockfile or a missing dependency. A required check on a clean checkout stops failing tests, lint errors and formatting drift from reaching `main`.

### feature-2: CLAUDE.md heuristics and testing rules

- **What:** Replaced hard-coded versions, command paths and plan-bound steps in `CLAUDE.md` with heuristics that say where to look and why. Moved test conventions into a path-scoped `.claude/rules/testing.md`.
- **Why:** The old rules would break as soon as a new tool or a task outside the plan appeared, and test guidance was loaded in every session instead of only when working on tests.

### feature-1: Scaffold and tooling

- **What:** Set up the Vite + React + TypeScript project with Tailwind v4, shadcn/ui, ESLint, Prettier and Vitest. Added project guidance (`CLAUDE.md`) and a verify skill for the full check gate.
- **Why:** The WorkflowCanvas MVP needs a working, linted and tested foundation before any feature work starts.

## Bugfixes
