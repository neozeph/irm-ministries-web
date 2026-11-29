# 033 — Align dashboard tests with uncluttered metrics

Cause: spec 031 intentionally removed unavailable comparison messages and metric date ranges. Older report and browser tests still expected that copy.

- [x] Reproduced both failing RevisionII attendance-state tests before editing.
- [x] Replace stale copy assertions with checks for the correct numeric/unknown value and no comparison hint. Preserve the separate empty attendance-chart check and the existing positive-comparison test.
- [x] Update the same obsolete expectations in dashboard summary and service cache browser tests. Keep report count/cache checks intact.
- [x] Full unit suite passed: 473 tests across 66 files. All 5 affected mobile/desktop browser tests and typecheck passed.

Test-only correction. No dashboard behavior or database change.
