---
name: verify
description: Run the project's full verification gate (typecheck, lint, test, build) and report each result. Use when the user types /verify or asks to run the gate.
disable-model-invocation: true
---

Run the gate from the repo root, one command at a time, so each result is attributable. pnpm must run with the sandbox disabled (it needs its global store and the network).

1. `pnpm typecheck`
2. `pnpm lint`
3. `pnpm test`
4. `pnpm build`

Continue through all four even if one fails. Then report a table of command → exit code, and for each failure quote the first error lines and name the file. Do not claim the gate passes unless all four exited 0 in this run.
