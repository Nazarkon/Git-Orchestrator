# feature-10: Architecture scaffold — decisions

## 2026-12-22 — One instructions file for all agents
- **Decision:** The project rules moved unchanged from `CLAUDE.md` to `AGENTS.md`; `CLAUDE.md` only imports it.
- **Why:** Claude Code and other agents read the same rules.

## 2026-12-22 — Context boundaries are checked by ESLint's built-in rule
- **Decision:** `no-restricted-imports` blocks forbidden imports between contexts, with tests in `tests/architecture/`.
- **Why:** A written rule alone is easy to break, and the built-in rule needs no new dependency.
- **Alternatives considered:** A boundaries plugin (rejected: extra dependency for three rules). The built-in rule does not check dynamic `import()`.

## 2026-12-22 — `selectors.ts` is an explicit exception
- **Decision:** `src/workflow/selectors.ts` may still import `@xyflow/react`.
- **Why:** The project already has code, and this change does not move it.
- **Alternatives considered:** Moving the file to `src/canvas/` now (deferred).

## 2026-12-22 — The architecture maps are tracked in git
- **Decision:** `docs/bc-map.md` and `docs/architecture-map.md` are committed; the rest of `docs/` stays ignored.
- **Why:** `ARCHITECTURE.md` and `AGENTS.md` link to them.
