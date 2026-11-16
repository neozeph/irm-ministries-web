# Revision II blocker resolution report

Reviewed November 11, 2026. **Production deployment remains HOLD.** Recommendation: **READY FOR PROJECT MANAGER REVIEW**, subject to the independent gates below. No hosted migrations, deployments, restores, erases, account changes, or production writes were performed.

Subsequent preparation and current evidence are recorded in the [final review and staging verification report](REVISION_II_STAGING_VERIFICATION.md). This earlier report retains its original test counts and benchmark results; neither report authorizes remote execution or lifts the production HOLD.

## 1. Executive summary

The three reported defects have local implementation fixes and regression coverage. Restore validates raw JSON financial amounts before PostgreSQL typemod coercion, backup v1 has strict server and browser validation, and migration 005 retains the original Giving RPC alongside a separate method-aware v2 RPC. This is a review candidate, not production approval.

## 2. Original release blockers

| Blocker | Original behavior | Candidate behavior |
| --- | --- | --- |
| Financial precision | `12.345` became `12.35` before validation | Reject original overprecision before normalization or writes |
| Backup validation | Missing identity/version and invalid export dates passed direct RPC preview | Required metadata, exact JSON types, finite calendar dates and timezone-bearing timestamps |
| Giving compatibility | Dropped seven-argument RPC broke older browser tabs | Retain original function; new frontend calls `save_giving_v2` |

## 3. Root causes

Migration 006 populated `giving_records.amount numeric(12,2)` before checking scale. Its metadata comparisons used SQL null-propagating `<>`, and its timestamp check required only a non-null string. Migration 005 replaced an existing browser-visible RPC without a compatibility interval. Pending local TypeScript table/return declarations also omitted Giving Method.

## 4. Files and migrations modified

- `supabase/migrations/20261111000500_reporting_settings.sql`: keep the legacy function; introduce `save_giving_v2` with an explicit approved method and pre-coercion numeric scale check.
- `supabase/migrations/20261111000600_backup_restore.sql`: private shape/date validators, download validation, pre-coercion financial checks, canonical service-pair duplicate comparison. Merge, locks, authorization and audited transactions remain enforced.
- Migration 007 was inspected and remains unchanged.
- `src/features/settings/backupValidation.ts`, `backup.ts`: original-token JSON validation and strict v1 parsing, including limits and duplicate-field rejection.
- `src/features/settings/SettingsPage.tsx`: safe validation messages, release loaded backup data when dialogs close/succeed, validate downloaded content, preview optional profile changes.
- `src/services/apiSettings.ts`: expose only constrained field-location errors, conceal arbitrary server messages.
- `src/services/apiGiving.ts`: call the v2 contract. `src/types/database.generated.ts`: correct pending method fields and retain both RPC signatures. These are still local pending declarations, not newly generated hosted types.
- Regression files: `src/test/database/revisionIIRelease.test.ts`, `src/test/database/givingRecords.test.ts`, `src/features/settings/backupValidation.test.ts`, `SettingsPage.test.tsx`, `src/services/apiGiving.test.ts`, `apiSettings.test.ts`.
- `scripts/verify-backup-performance.mjs`: reproducible fictional-data benchmark; only creates disposable in-memory PGlite, never reads connection credentials.
- `package.json`, `package-lock.json`: compatible Vite 6.4.5 security patch. Deployment/readiness, Database, Security and Revision II specification documents updated.

The workspace already contained substantial uncommitted Revision II work. This list describes this blocker-resolution work, not every change reported by Git.

## 5. Implementation details

Backup format remains `irm-church-backup`, numeric version `1`. Required sections are church, groups, members, services, attendance and giving. All expected record properties must exist; only explicitly nullable fields accept JSON null. Coercible strings such as attendance `"true"` are rejected. Unknown properties, invalid UUID strings, malformed section structures and unsupported versions fail validation.

Dates use real `YYYY-MM-DD` calendar dates. Timestamps use RFC3339 `YYYY-MM-DDTHH:mm:ss[.fraction](Z|±HH:MM)`, 1–6 optional fractional digits, hours 00–23, seconds 00–59, offset no greater than ±14:00. Impossible dates, infinity, date-only timestamps and 24:00 are rejected. Supported payload limit: 20 MiB (browser original bytes and server normalized JSONB bytes separately); 50,000 rows per collection. These are rejection ceilings, not performance guarantees.

Giving amounts must be positive JSON numbers below 10,000,000,000 with at most two fractional digits, including trailing digits: `12.340` is rejected before numeric(12,2). `12.34`, `12.3` and `12.00` preserve monetary meaning. Null, missing, string, non-finite/malformed, zero, negative, oversized and overprecision amounts fail. Browser validation runs on original JSON tokens before `JSON.parse`; text inside addresses is never mistaken for an amount property. PostgreSQL JSONB has already normalized exponent syntax and duplicate keys before the RPC body can inspect them; the database validates the resulting exact numeric value/scale, while uploaded files additionally reject duplicate keys and amount exponent notation. No money is rounded to make invalid input pass.

Field errors identify locations such as `giving[2].amount`, without including names or financial values. Server domain, FK and conflict validation remains authoritative after browser validation. Restore validates the entire payload, locks affected tables, revalidates, inserts in dependency order and couples its audit entry to the same transaction. Existing identical records are skipped; conflicting records block the entire operation. Optional church-profile replacement requires explicit selection, visible before/after values and a matching current revision.

## 6. Tests added

Actual PostgreSQL functions run inside PGlite with the complete migration chain and disposable auth/profile fixtures. This exercises SQL, function permissions, RLS and transactions rather than mocking backend responses. It does not reproduce hosted GoTrue, PostgREST, JWT signatures or gateway limits.

The 43 backend regression cases cover monetary bounds/precision, missing metadata/sections, wrong types, timestamp validation, canonical duplicate services, broken references, conflicts, stale profile revision, old-tab/new Giving contracts and method analytics. Anonymous, unapproved and inactive callers are denied backup, preview, restore and erase. Injected failures on final protected audit insertion prove restore and erase roll back business changes. Erase tests verify exact typed confirmation, preserved Auth/users/profiles/settings/groups/prior audits and append-only audit protection.

Nineteen browser parser cases cover original numeric tokens, timestamps, duplicate keys and harmless amount-like address text. Repository tests cover safe error disclosure and new Giving RPC/method mapping. Existing Settings component tests cover confirmation/cancellation, preview and profile behavior.

## 7. Test execution results

TDD evidence before implementation: backend **14 passed / 29 failed**; browser validator **5 passed / 14 failed**. Targeted corrected browser validator: **19 passed**. Backend correction: **43 passed**.

Final verification commands (local only):

```powershell
npm.cmd test -- --reporter=json --outputFile=.impeccable/blockers-final.json
npm.cmd run typecheck
npm.cmd run build
npm.cmd audit --json
node scripts/verify-backup-performance.mjs
```

Final rerun: **194 tests passed, 0 failed, across 50 files**. TypeScript and production build passed with Vite 6.4.5. Audit reports **2 moderate package findings**, zero high/critical; its nonzero exit is an outstanding finding, not a clean audit.

An intermediate run had one existing Attendance UI test exceed its 5-second deadline while the large SQL benchmark ran concurrently (193/194 passed). An intermediate TypeScript/build run found a duplicate pending type property, which was corrected before the passing build. These failed attempts are disclosed rather than counted as passing verification.

Measured fictional-data round trips on this Windows machine, in-memory PostgreSQL:

| Scenario | Members / services / attendance / giving | Compact bytes | Preview | Restore | Download | Node heap / process RSS |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Small | 6 / 2 / 12 / 2 | 5,668 | 24 ms | 28 ms | 4 ms | 18 / 314 MiB |
| Expected-sized sample | 150 / 26 / 3,900 / 100 | 998,352 | 1,039 ms | 1,436 ms | 219 ms | 20 / 339 MiB |
| Larger sample | 500 / 52 / 26,000 / 1,000 | 6,587,588 | 13,396 ms | 29,937 ms | 1,396 ms | 34 / 464 MiB |

Downloads had matching attendance counts; every scenario was restored and erased only in the disposable benchmark. RSS includes PostgreSQL WebAssembly runtime and is not a browser or hosted PostgreSQL memory estimate. Concurrent tests contributed load; these are observations, not capacity promises. A preview-only baseline before strict validation measured 22 / 826 / 10,967 ms respectively; corrected preview-only measured 28 / 1,012 / 12,381 ms.

## 8. Security review findings

All privileged operations require `auth.uid()` to match an active approved internal profile. Anonymous EXECUTE is revoked; authenticated EXECUTE alone grants no admin authority. SECURITY DEFINER functions pin search paths and qualify tables; private helpers are not browser-callable. No service-role credentials were requested, retrieved, added or exposed. Production security configuration and authentication were untouched.

Erase deletes giving, attendance, services and members in dependency order, preserving accounts, profiles, church settings, fixed groups and append-only audits. Backend exact confirmation and audit insertion are mandatory. The current single-admin-role model permits **every active administrator** to erase/export/restore; PM/church approval of this authority remains required. A partial new role model was not introduced.

Backups are sensitive plaintext personal/financial application snapshots, not full disaster-recovery backups. They exclude credentials, Auth accounts and audit history. No backup is logged or persisted to localStorage/query cache; temporary dialog state is cleared, and downloaded Blob URLs use the existing revocation helper. Files remain wherever the administrator/browser saves them. Use private, access-controlled encrypted device/storage with HTTPS transfer, approved retention and secure deletion; never commit, email casually or publish them. Administrators must verify an isolated restore before relying on a file for erase recovery. No custom encryption was added: key custody, recovery ownership and lost-key recovery require an approved complete plan first.

Dependency review:

| Finding | Application exposure | Action |
| --- | --- | --- |
| Vite `server.fs.deny` query bypass, [GHSA-8g5g-mxqh-grgj](https://github.com/advisories/GHSA-8g5g-mxqh-grgj) | Development server; not the generated static production files | Upgraded 6.4.4 → 6.4.5; no longer reported. Keep dev/preview servers private; serve production static artifacts. |
| React Router open redirect, [GHSA-wrjc-x8rr-h8h6](https://github.com/advisories/GHSA-wrjc-x8rr-h8h6) | Production dependency; exploit needs attacker-controlled navigation targets | Inspected routes use fixed internal paths or internal UUID routes, no untrusted arbitrary destination found. Preserve that constraint; PM must accept residual package risk or authorize a tested Router 7 upgrade. |
| React Router SSR constructor injection, [GHSA-337j-9hxr-rhxg](https://github.com/advisories/GHSA-337j-9hxr-rhxg) | Vulnerable dependency installed, but this app uses `createRoot` + BrowserRouter with no SSR hydration | No affected application call path identified. Do not add SSR/hydration without revisiting; plan tested major upgrade. |

The original three moderate **package** findings were Vite, react-router and react-router-dom (the latter inherits Router findings); they are not three independent advisory root causes. The two remaining package findings resolve through a major Router upgrade (audit suggests 7.18.5); no forced major upgrade or `audit fix --force` was run. Both Router advisories list 7.18.0 as the patched lower bound.

## 9. Backward compatibility findings

Migration 003's original `save_giving(uuid,timestamptz,uuid,date,uuid,text,numeric)` remains unchanged and callable by its authorized callers. Legacy creates leave `giving_method` NULL (unknown), legacy edits preserve existing method, and existing column/list/delete contracts remain available. New method-aware writes call the separate `save_giving_v2`; omission of method is rejected there. Reports include unknown methods as Not recorded, never fabricate Cash. Distinct RPC names avoid optional-argument overload ambiguity in PostgREST.

The SQL regression simulates an already-open old tab sending its original function and arguments after migrations, then alternates v2 and legacy updates and verifies method/report totals. This is SQL-contract evidence, not an executed two-browser/PostgREST rollout test. The latter is an independent staging gate. Retiring legacy writes requires a separately approved migration, observed client adoption and notified/reloaded administrators; do not silently remove it in this release.

New frontend Dashboard/Reports/Settings/exports require 005–007. Apply those migrations before switching the matching frontend, only after independent release approval. Old Giving can remain operational during this interval by the tested contract; new Settings screens must not be deployed early. Pending type declarations were corrected and compile, but official schema generation/parity remains a staging gate.

## 10. Remaining risks

- Large restore is synchronous and holds business-table locks. The ~30-second local sample is unsuitable as a guaranteed hosted request envelope. Existing per-row checks/array scans scale poorly. Actual gateway payload limits, statement timeouts, network failure/commit ambiguity and browser responsiveness were **not measured**. Verify the approved expected dataset on an isolated hosted project; for larger datasets use a separately designed trusted queued/batched import with staging and atomic promotion, not partial commits or weakened checks.
- The 20 MiB normalized server cap differs from original file byte size; a compact file near the ceiling can expand in JSONB and be rejected. PostgreSQL parses JSONB before function-level validation; infrastructure request/time limits are still necessary.
- Preexisting legacy contacts that violate current new-member rules can merge unchanged while records exist, but fail restoration into an emptied dataset. No contact data was rewritten. Verify every intended erase-recovery backup in isolation first; resolve legacy data with approved corrections before erase.
- All-active-admin erase authority, plaintext file custody and residual Router advisories need explicit risk ownership. Backup authenticity/signatures and full database/Auth/Storage recovery are outside application snapshot v1.
- RLS/JWT/HTTP behavior, officially generated types, hosted capacity, concurrency under real load and browser rollout have not been certified by local PGlite tests.

## 11. Manual verification requirements

In an explicitly authorized isolated Supabase project, apply the full chain; generate types and compare the method/RPC contracts; run anonymous, inactive, unapproved and active-admin HTTP calls. Keep old and new clients open together and exercise legacy creates/edits, v2 method selection, delete/list/report behavior and schema-cache refresh. Use fictional data to verify valid snapshot round trip, conflicts, audit protection, rollback, optional profile revision, exact erase scope and reload after ambiguous failure. Check size/time limits against the approved workload and compare record counts/totals. Verify desktop/mobile Settings field-error/profile preview/cancel behavior. Do not use production erase as a smoke test.

## 12. Production deployment recommendations

**READY FOR PROJECT MANAGER REVIEW; production remains HOLD.** PM must independently review this patch, residual risks, official type parity, staging results and recovery ownership, then explicitly approve any release execution. This document grants no authorization.

After approval only: secure verified recovery point; confirm target and pending migration history; execute **005 → 006 → 007**; verify settings initialization and historical methods remain unknown, preserved data counts and RLS; refresh/verify RPC schema cache; release the matching validated frontend; ask administrators to reload; smoke-test dashboard, reports, Giving and non-destructive exports. Privileged restore/erase need separately intended operator action, not deployment smoke tests. Do not edit an already-applied migration; if any target already applied these IDs, prepare reviewed forward migrations instead.

Rollback is application rollback plus forward corrective SQL/recovery, not blindly dropping additive columns or privileged functions. The retained legacy RPC supports previous Giving clients. Preserve new method data, audit entries and profiles. A transaction failure leaves no partial restore/erase; a network timeout alone does not prove rollback—inspect current state/audit before retrying. Full recovery requires an independently verified provider/database backup plan.
