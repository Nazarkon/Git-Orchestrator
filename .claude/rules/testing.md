---
paths:
  - "tests/**/*.{ts,tsx}"
  - "src/**/*.test.{ts,tsx}"
---

# Testing rules

- Query by role or label (Testing Library), not by class name or test id, unless no accessible query exists. Reason: tests that follow accessibility survive markup refactors.
- Test graph → YAML conversion as pure functions with plain data in and a YAML string out. Reason: it is the core of the MVP and needs no React to verify.
- One behaviour per test; name it after the behaviour, not the function.
- Every change ships with tests for its main behaviour and its edge cases. Reason: CI only proves tests pass, not that they exist.
