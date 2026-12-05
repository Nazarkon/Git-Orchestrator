# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Git-Orchestrator is a solo pet project. Its core feature, WorkflowCanvas, is a visual canvas plus property inspector for designing GitHub Actions workflows with a live YAML preview. Current goal: read-only MVP (graph → YAML).

Spec: `docs/specs/workflow-canvas-spec.md`. Plan: `docs/superpowers/plans/2026-12-05-workflow-canvas-mvp.md`. (`docs/` is gitignored.)

## Tools

pnpm, Vite, React, TypeScript (strict, pinned `~5.9`), Tailwind v4, shadcn/ui, `@xyflow/react`, Zustand, `yaml`, Monaco, ESLint + Prettier, Vitest + Testing Library.

## Commands

- `pnpm dev` / `pnpm build` / `pnpm typecheck` / `pnpm lint` / `pnpm test` / `pnpm format`
- Full gate (must pass after every plan task): `pnpm typecheck && pnpm lint && pnpm test && pnpm build`
- Single test: `pnpm exec vitest run tests/path/file.test.ts`
- Run `pnpm` with the sandbox disabled (it needs its global store and the network).

## Workflow

- Work through the plan task by task, in order, on a `feature/<n>-<slug>` or `bugfix/<n>-<slug>` branch. No worktrees.
- Commit each task with the message the plan gives. Stage files explicitly.
- When a ticket is done: `/record-decisions`, `/update-changelog`, then `/create-pr` (title like `feature-1: Title`).
- Only push through `/create-pr`, which squashes the branch into one commit, pushes it and opens the PR. Never push otherwise, and never merge.
