# feature-9: YAML generation — decisions

## 2026-12-16 — Empty `run`, `uses` and `runs-on` are still written
- **Decision:** These keys are emitted as empty strings, while every other empty field is omitted.
- **Why:** The schema rejects a step without `run` or `uses` and a job without `runs-on`, and newly added steps start empty.
- **Alternatives considered:** Omitting them as the plan's "omit empty fields" rule says (rejected: the output fails the schema).

## 2026-12-16 — The GitHub workflow schema is vendored
- **Decision:** The SchemaStore schema lives in `tests/schema/` and is excluded from Prettier.
- **Why:** Tests run offline, and the file stays identical to upstream.
