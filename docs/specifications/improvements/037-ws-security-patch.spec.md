# 037 — Patch the ws development dependency

The npm security check reported GHSA-37g9-w4hg-h9qr in ws 8.22.2, installed through jsdom for Vitest. The CI threshold rejects moderate or higher severity findings.

- [x] Apply compatible npm audit fix. Only ws changed to 8.23.1 in package-lock.json. package.json and application code unchanged.
- [x] npm ls ws confirms jsdom uses the patched version.
- [x] npm audit --audit-level=moderate passes with zero vulnerabilities.
- [x] Full unit/database regression suite passes: 497 tests across 68 files.

Local dependency update only. Commit/push the lockfile so GitHub Actions installs the patched dependency. No database migration, hosted configuration, or account change.
