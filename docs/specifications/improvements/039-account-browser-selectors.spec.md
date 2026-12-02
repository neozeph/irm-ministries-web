# 039 — Account browser selectors after role labels

The five reported browser failures are stale selectors introduced by spec 035's role labels. Username cells now include mobile role text, so exact combined-text matching fails even when the username is visible. The added desktop Role column also makes the first data cell the role instead of account status.

- [x] Inspect all five CI failures and identify equivalent stale selectors across browser tests.
- [x] Reproduce the stale exact-text search assertion locally before editing.
- [x] Locate account rows by accessible row names and the Active status cell by name instead of column index. Preserve search ordering, logout privacy, recovery placement and denied-deactivation assertions.
- [x] All 132 browser tests passed, including the five reported failures. Typecheck and git diff whitespace checks passed.

Test-only correction. No application, permissions, database or hosted changes. GitHub verification follows commit/push.
