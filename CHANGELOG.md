# Changelog

## Features

### feature-2: CLAUDE.md heuristics and testing rules
- **What:** Replaced hard-coded versions, command paths and plan-bound steps in `CLAUDE.md` with heuristics that say where to look and why. Moved test conventions into a path-scoped `.claude/rules/testing.md`.
- **Why:** The old rules would break as soon as a new tool or a task outside the plan appeared, and test guidance was loaded in every session instead of only when working on tests.

### feature-1: Scaffold and tooling
- **What:** Set up the Vite + React + TypeScript project with Tailwind v4, shadcn/ui, ESLint, Prettier and Vitest. Added project guidance (`CLAUDE.md`) and a verify skill for the full check gate.
- **Why:** The WorkflowCanvas MVP needs a working, linted and tested foundation before any feature work starts.

## Bugfixes
