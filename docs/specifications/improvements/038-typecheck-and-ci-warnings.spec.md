# 038 — Fix sidebar mock type and CI warnings

## Causes

- The sidebar RPC mock inferred successful data as string/boolean and error as null. Its failure fixture supplies null data and an error object, which unit execution accepts but TypeScript correctly rejects. This was introduced while preserving the original sidebar regression alongside role tests.
- checkout/setup-node/upload-artifact v4 declare Node 20 independently from the application Node 24 setting.
- Browser-artifact upload ran after any earlier job failure, including typecheck failures before browser tests produced files.

## Tasks

- [x] Reproduce the exact TS2322 errors locally.
- [x] Explicitly type the RPC result to include success and failure cases without casts or disabled checks.
- [x] Use verified Node 24 actions: checkout v5, setup-node v5, upload-artifact v6. Keep the application Node 24 setting.
- [x] Identify the browser step and upload artifacts only on that step's failure. Ignore empty uploads if browser startup produced no files. Preserve real browser failure reporting and job failure status.
- [x] All four sidebar regressions, both typechecks, and production build passed. Workflow structure reviewed and action versions/browser-step artifact condition statically checked. A YAML parser was unavailable locally; GitHub execution remains pending.

Local fixes only. GitHub-hosted execution must be confirmed after commit/push. No application behavior, dependency, database or hosted configuration changes.
