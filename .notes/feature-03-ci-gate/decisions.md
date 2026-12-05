# feature-3: CI gate — decisions

## 2026-12-05 — Tests must pass; coverage is not enforced yet
- **Decision:** CI runs the test suite and fails if any test fails. It does not enforce a coverage threshold. "Tests cover main behaviour and edge cases" is a writing rule in `.claude/rules/testing.md`, enforced by review.
- **Why:** CI can prove tests pass, not that the right tests exist. The suite is one smoke test, so any threshold would be an invented number.
- **Alternatives considered:** A coverage gate with `@vitest/coverage-v8` (deferred to a later ticket, once T2 to T4 give it something to measure).

## 2026-12-05 — Required check, not advisory
- **Decision:** A red run must block merging, by requiring the `All checks passed` check on `main`.
- **Why:** The goal is to avoid as many issues as possible reaching `main`. A warning that can be ignored with one click doesn't deliver that.
- **Alternatives considered:** Warn only (rejected: defeats the point). The cost is that a broken workflow or flaky test blocks merging until fixed; the author is admin and can bypass in an emergency.

## 2026-12-05 — Five parallel jobs plus one aggregator
- **Decision:** `Typecheck`, `Lint`, `Format`, `Test` and `Build` run as parallel matrix jobs; a final job `All checks passed` depends on all of them and is the only required check.
- **Why:** The author wanted every failure visible in one run, with a per-check status on the PR. The aggregator keeps branch protection to a single name, and it tests `needs.checks.result == "success"` so a cancelled or skipped check is red, not green.
- **Alternatives considered:** One sequential job (stops at the first failure); one job where every step still runs after a failure (recommended for cost, one install instead of five). Five required checks directly (rejected: renaming or adding a check would need a branch protection edit each time).

## 2026-12-05 — Plain-language check names
- **Decision:** File `quality-gate.yml`, workflow `Quality gate`, jobs named by a matrix label, aggregator named `All checks passed`.
- **Why:** The checks list on a PR and the branch protection settings read as sentences. GitHub matches a required check by job name, so the name was settled before anything was required.
- **Alternatives considered:** `ci.yml` with a job `ci` and jobs named after the script (`format:check`): cryptic in the PR list.

## 2026-12-05 — Pin Node and pnpm in the repo, not the workflow
- **Decision:** `packageManager: pnpm@12.11.2` in `package.json` and `.nvmrc` with `24`. The workflow reads both.
- **Why:** One place to change, and CI cannot drift from local. The repo had neither field, so there was nothing to match.
- **Alternatives considered:** Hard-coding versions in the workflow (a second place to keep in sync). Caveat: `.nvmrc` is a range (`24`, local is 24.11.1), and `pnpm/action-setup` supports pnpm 12 and earlier, so bumping `packageManager` past 12 means switching to `pnpm/setup@v1`.

## 2026-12-05 — Commit the lockfile's pnpm self-pin section
- **Decision:** `pnpm-lock.yaml` is committed with the extra section pnpm 12 writes once `packageManager` is set (+158 lines).
- **Why:** It pins the exact pnpm build CI uses, and `pnpm install --frozen-lockfile` still accepts it.
- **Alternatives considered:** Reverting the lockfile change (rejected: pnpm would rewrite it on the next install). Cost: contributors on pnpm 10 or earlier may hit parse errors; accepted for a solo project.

## 2026-12-05 — Prettier checks project files only
- **Decision:** `.prettierignore` gains `CLAUDE.md`, `.notes/` and `.superpowers/`. `README.md` and `CHANGELOG.md` are formatted once and stay checked.
- **Why:** The author wants Claude-related files left alone. `.superpowers/` was an addition made while implementing, since Prettier flagged the scratch workspace locally.
- **Alternatives considered:** Ignoring `CHANGELOG.md` too (rejected: one unchecked project file). Cost: every future changelog entry has to be Prettier-clean or `Format` goes red.

## 2026-12-05 — Action versions are the current majors, pinned by tag
- **Decision:** `actions/checkout@v7`, `actions/setup-node@v7`, `pnpm/action-setup@v6`, by major tag, with `contents: read` permissions.
- **Why:** The versions in the plan were from memory; the tags were checked on GitHub. Major tags keep upkeep low for a solo repo.
- **Alternatives considered:** Pinning to commit SHAs (safer, but upkeep the project doesn't need yet).

## 2026-12-05 — Aggregator uses `always()`, not `!cancelled()`
- **Decision:** The `All checks passed` job runs with `if: always()`.
- **Why:** With `!cancelled()` the job can be skipped, and GitHub counts a skipped required check as passing. The cost is that superseded PR runs show a red `All checks passed` on old commits; the head commit is unaffected.
