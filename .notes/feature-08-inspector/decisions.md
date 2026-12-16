# feature-8: Inspector — decisions

## 2026-12-16 — Delete keys are inactive inside the inspector
- **Decision:** The inspector column has the React Flow `nokey` class.
- **Why:** `Backspace` on a focused inspector button deleted the selected job.
- **Alternatives considered:** None.

## 2026-12-16 — Duplicate `env`/`with` keys are not saved
- **Decision:** `KeyValueEditor` shows an error and emits nothing while two rows share a key.
- **Why:** A map would silently drop one of the rows.

## 2026-12-16 — `schedule` never holds an empty list
- **Decision:** Checking `schedule` adds `0 0 * * *`, and an emptied cron box shows an error without being saved.
- **Why:** The store drops empty crons, so the checkbox would uncheck itself.

## 2026-12-16 — Emptied optional fields are removed
- **Decision:** Empty name, shell, working-directory and branch filters are omitted from the document.
- **Why:** `''` or `branches: []` would mean something else in the generated YAML.

## 2026-12-16 — Free-text inputs keep a local draft
- **Decision:** The job id is committed on blur or Enter; branches and crons keep the raw text while committing the parsed value.
- **Why:** `needs` must not follow a half-typed id, and parsing on each keystroke would eat commas and new lines.
