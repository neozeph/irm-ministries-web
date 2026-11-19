# P3-21 — Staging Giving error verification

November 20, 2026 (Asia/Manila). **Passed on disposable staging only. Production remains HOLD.**

## Result and evidence

Applied only `supabase/migrations/20261119001300_giving_save_error_codes.sql` to staging project `afzxkbamwjmrvnhgfozs`. Dry run identified one migration. Execution applied that migration with no seeds or roles. Migration count changed from 14 to 15.

Reviewed migration SHA-256: `18824e125897b768980a6d509efa382bac3ec91c692523958a8b1311f71a87fd`.

`scripts/verify-staging-giving-errors.mjs` captured a read-only baseline, verified the installed function body against the reviewed source, then submitted two requests using an existing run-owned artificial operator. The service credential only provisioned that fixture session; actual RPC requests used its authenticated session.

| Hosted REST request | Observed result | Practical outcome |
| --- | --- | --- |
| Existing receipt, stale revision, amount 130 | HTTP **409**, code **PT409** | A stale editor cannot overwrite the saved receipt. The frontend can recognize a conflict. |
| Existing receipt, invalid amount 0 | HTTP **400**, code **22023** | Explicit invalid input can be distinguished from an uncertain transport failure. |

The final receipt remains **PHP 125.00**, with its exact prior revision and date-based association unchanged. Hashes of all eight public application tables, including audit history, match the baseline. Auth identity IDs, invitation metadata, management-operation metadata and operator designation also match. Both previously accepted test administrators remain inactive and non-operators. RLS, authenticated execution, anonymous denial, security-definer behavior and the empty search path were verified.

The ignored checkpoint `.staging/p3-21-giving-errors.json` records the baseline, sanitized HTTP outcomes and final preservation checks. The script pins the project and migration hash, checks fixture ownership, refuses repeated probes and stops on unexpected results. Syntax validation passed; omitting the explicit probe flag was confirmed to stop before any remote request. An initial sandbox-restricted baseline invocation failed before a checkpoint was captured; the authorized network invocation then captured it successfully.

## Scope and limits

No business write succeeded, account was activated, invitation email was sent, frontend was deployed or Auth/SMTP setting was changed. The artificial operator's temporary authentication can generate provider session metadata/logs; the preservation claim concerns the explicitly checked data and identity IDs, not every Auth field. Credentials and session material were kept in memory and are absent from this report and the sanitized contract fixture.

This establishes a new hosted error-contract observation. It does not reconstruct the uncaptured historical A-account response. The browser recovery flow was covered by P3-20's isolated tests, not repeated with real user passwords here. Denial codes, transport uncertainty and other database branches were not newly probed remotely. P3-20's 442 local tests and 45 browser scenarios remain prior evidence, not a new full-suite run for this staging execution.

## Next roadmap task

Review and pin the combined source changes, then have the user commit/push and verify hosted CI for that exact revision before PR/merge. The earlier P3-17 manifest covers an older candidate only. Follow with scoped backup/restore and operational release acceptance. Public domain, canonical/sitemap setup, hosting checks and production approval remain open. No Git staging, commit, push or PR action occurred.
