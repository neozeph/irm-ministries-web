# Revision II final review and staging verification preparation

Subsequent scoped authorization: migrations 005?007 were applied to the existing project after explicit user approval. See the [database execution record](REVISION_II_DEPLOYMENT.md). Public types were regenerated and existing accounts/business records preserved. This report retains its earlier evidence and staging limits; frontend deployment and hosted restore/erase were not performed, and full release certification remains HOLD.


November 11, 2026. **Recommendation: READY FOR STAGING REVIEW. Production remains HOLD.**

| Stage | Status |
| --- | --- |
| Implemented and locally tested | Complete, with the test-run limitation below |
| Prepared for staging | Checklist, audit preflight and expected evidence prepared |
| Verified in hosted staging | **Not executed**; no approved staging reference/configuration supplied |
| Approved for production | **No — HOLD** |

This task executed no remote Supabase commands, hosted migrations, deployments, restore/erase operations, Auth configuration or account changes. Existing unrelated/uncommitted work was preserved. References to later staging actions are instructions for a separately authorized operator, not evidence of execution or authorization.

## A. Executive summary

Backup validation now requires canonical minute-precision `HH:MM:SS` on both browser and SQL boundaries. Storage remains PostgreSQL `time without time zone`; ordinary service-entry forms and existing records were not changed. The full-chain database fixture confirms that an input stored as `08:00` exports as `08:00:00` through the actual backup RPC.

Migration 005's action/entity allowlists cover all historical application audit values found in the migration chain. A read-only SQL preflight and disposable database tests now verify that conclusion and detect unknown historical values without rewriting history. No constraint correction or new forward migration was needed for the known chain.

The existing erase integration test retains its preservation/confirmation assertions and additionally restores its complete current snapshot, calls Dashboard and Backup as the authenticated administrator, compares recovered data, checks protected identities/audits, and verifies anonymous denial again.

No Giving, RLS, authentication, dependency, service-storage or production configuration changes were made in this preparation task. Migration 005 and 007 remain unchanged.

## B. Findings addressed and review results

### Canonical time — demonstrated defect, corrected locally

PostgreSQL accepted aliases before validation, while the browser checked only string type. Both now enforce `^([01][0-9]|2[0-3]):[0-5][0-9]:00$` before casts. Valid boundaries include `00:00:00` and `23:59:00`; shorthand, AM/PM, whitespace, fractions/timezones, nonzero seconds, out-of-range components, empty/non-string values are rejected with `services[1].service_time`.

Initially eighteen cases were added on each boundary. Before correction the focused suite had **74 pass / 24 fail**: browser acceptance and SQL acceptance or insufficiently specific errors reproduced the finding. After correction **98/98 passed**. A further trailing-newline case on each boundary also passes, bringing the final focused suite to **100 cases**. The duplicate-service regression now uses two canonical strings so duplicate-pair coverage remains independent of format rejection.

### Audit constraints — compatibility risk investigated, no missing known values

| Source | Legitimate actions | Entity types |
| --- | --- | --- |
| Foundation and its profile/member triggers | profile.created, profile.updated, member.created, member.updated | profile, member |
| Member-management deletion RPC | member.deleted | member |
| Giving audit trigger, migration 003 | giving.created, giving.updated, giving.deleted | giving |
| Revision II settings/backup/restore/erase/export, 005–007 | settings.updated, data.backup, data.restored, data.erased | settings, data |

There are no additional service/attendance audit action strings in the current migration chain. This is an inventory of implemented writers, not a claim that every application action has audit coverage. Provisioning uses the existing profile trigger. Migration 005 contains the complete union above; existing 003 constraints are a subset.

Prepared artifact: [revision_ii_audit_preflight.sql](../../supabase/operations/revision_ii_audit_preflight.sql). It runs a `BEGIN READ ONLY` transaction and returns only offending audit IDs, action/entity names and violation flags, excluding payloads/PII. Expected result: **zero rows**. Non-empty output blocks migration approval; identify the originating writer and schema history. Do not delete, mutate, truncate or disable audit protection to make it pass. An unexpected legitimate event requires an explicitly reviewed forward migration preserving the historical event and append-only semantics, not an edit to an already-applied migration or a catch-all unrestricted constraint.

Tests create all eight pre-005 actions in disposable PostgreSQL, run the preflight without changes, apply the actual 005 migration and compare complete audit rows. A second test simulates external schema drift locally, proves an unknown action/entity is reported, and again compares unchanged audit history. Preflight literals are checked against actual installed constraint definitions to prevent checklist/query drift. No hosted audit inventory or preflight was executed.

### Administrator usability — missing coverage, extended

The existing release test still proves exact confirmation, empty business tables after erase, preserved Auth users/profiles/settings/groups/audit IDs and append-only enforcement. After restoring the captured snapshot under `authenticated`, it now verifies:

- Dashboard member/active counts and restored service attendance reflect the fixture.
- Backup returns identical church/groups/members/services/attendance/giving sections.
- Auth/profile/protected data remain equal to their pre-erase state; prior audits remain and restore/erase/backup events exist.
- Clearing the user claim and switching to anonymous still denies Dashboard and Backup.

No runtime authorization change was needed. Direct SQL roles/claims are fixtures; successful tests do not certify hosted JWT, GoTrue or PostgREST.

### Focused security and compatibility review

| Area | Finding / evidence | Boundary |
| --- | --- | --- |
| Backup identity/shape | Exact format/version, required record properties, typed values and unknown-field rejection checked in parser/SQL; direct RPC regression coverage retained | Browser shape checks do not replace SQL group/domain/FK checks |
| Dates and money | Calendar/RFC3339 checks and raw JSON amount checks precede typemod coercion; overprecision/invalid batches leave no writes | JSONB normalizes duplicate keys/exponent spelling before RPC entry; browser validates original file tokens |
| Duplicate/FK/conflict checks | Identity and service/member pair validation, complete payload relationships, identical-record skip and conflict abort remain | Existing SQL tests; live concurrent clients not tested |
| Transaction safety | Restore locks all affected business tables/settings, revalidates, then writes; optional profile revision is checked; final audits share the transaction | Injected audit failure and stale-profile regression tests pass; hosted cancellation/concurrency unverified |
| Limits | Browser enforces 20 MiB original bytes/50,000 rows per collection; SQL enforces 20 MiB normalized JSONB/50,000 rows | Same configured ceilings, different byte representations; not a hosted capacity guarantee |
| Erase | Exact phrase; deletes giving → attendance → services → members; protected records survive; audit failure rolls back | All active admins retain authority; no narrower role model introduced |
| Giving compatibility | Original seven-argument function remains unchanged in 003; v2 has explicit method/scale validation; legacy edits preserve known method | Existing SQL/API tests pass; real old/new browser rollout not executed |
| Unknown methods | NULL remains unknown; Giving UI, report and export use Not recorded | Existing full-chain report/export assertions pass |
| Authorization | Functions check current active profile; public/anon EXECUTE denied; inactive/unapproved denial tests retained; RLS remains enforced | Local database roles and fixtures only |
| Privileged helpers | SECURITY DEFINER functions have empty pinned search paths and qualified application objects; validator/audit helper EXECUTE revoked | `private.is_active_admin` is intentionally executable by authenticated RLS callers; private schema is not exposed by local API config. Hosted exposure must be inspected |
| Credentials | Client reads only URL/publishable environment variables; local build scan found 0 modern secret-key/service-role JWT matches across 58 JS/HTML files | Pattern scan is not an exhaustive secret audit or hosting-environment certification; no secrets were retrieved |

No further demonstrated application defect was found in these reviewed paths. Observations and unverified behavior are listed separately below.

## C. Files changed in this task

| File | Reason |
| --- | --- |
| `supabase/migrations/20261111000600_backup_restore.sql` | Add raw canonical-time check to the pending local validator |
| `src/features/settings/backupValidation.ts` | Matching browser canonical-time rule |
| `src/features/settings/backupValidation.test.ts` | Nineteen valid/invalid time cases |
| `src/test/database/revisionIIRelease.test.ts` | Nineteen SQL time cases; retain canonical duplicate-pair coverage; strengthen actual erase/restore usability test |
| `supabase/operations/revision_ii_audit_preflight.sql` | Read-only audit constraint preflight, never executed remotely |
| `src/test/database/auditPreflight.test.ts` | Historical audit preservation, exact allowlist parity and drift detection tests |
| `docs/specifications/admin/revision-ii.spec.md` | Canonical-time and staging acceptance requirements |
| `docs/setup/REVISION_II_STAGING_VERIFICATION.md` | This review/evidence/checklist |
| `docs/setup/REVISION_II_DEPLOYMENT.md` | Link staging prerequisites/preflight and retain HOLD |
| `docs/setup/REVISION_II_READINESS_REVIEW.md` | Link current evidence while retaining historical findings/HOLD |
| `docs/setup/REVISION_II_BLOCKER_RESOLUTION_REPORT.md` | Point to the subsequent final-review report without rewriting earlier test evidence |

## D. Test execution

| Exact command | Actual result |
| --- | --- |
| `npm.cmd test -- src/features/settings/backupValidation.test.ts src/test/database/revisionIIRelease.test.ts --reporter=json --outputFile=.impeccable/staging-time-red.json` | Before fix: 74 passed, 24 failed / 98 cases; expected regression demonstration |
| `npm.cmd test -- src/features/settings/backupValidation.test.ts src/test/database/revisionIIRelease.test.ts --reporter=json --outputFile=.impeccable/staging-time-green.json` | After fix: 98 passed, 0 failed / 2 files |
| `npm.cmd test -- src/features/settings/backupValidation.test.ts src/test/database/revisionIIRelease.test.ts --reporter=json --outputFile=.impeccable/staging-newline-red.json` | Additional newline edge cases: 100 passed, 0 failed / 2 files (the output filename says red, but this run passed and required no further correction) |
| `npm.cmd test -- src/test/database/auditPreflight.test.ts src/test/database/revisionII.test.ts src/test/database/revisionIIRelease.test.ts src/features/settings/backupValidation.test.ts src/test/database/givingRecords.test.ts src/test/database/foundation.test.ts src/test/database/passwordPolicy.test.ts --reporter=verbose` | 108 passed, 0 failed / 7 files |
| `npm.cmd test -- --reporter=verbose` | 231 passed, 1 failed / 51 files: existing AttendanceDemoPage test exceeded 5 seconds under default concurrency |
| `npm.cmd test -- src/features/attendance/AttendanceDemoPage.test.tsx --reporter=verbose` | 5 passed, 0 failed; timed-out case passed alone in 1,118 ms |
| `npm.cmd test -- --reporter=verbose --maxWorkers=2` | Initial controlled run: 232 passed in 38.52 seconds. Final run including newline cases: **234 passed, 0 failed / 51 files, 39.34 seconds; no skipped tests** |
| `npm.cmd run typecheck` | Passed |
| `npm.cmd run build` | Passed; Vite 6.4.5, 5.16 seconds |
| `node scripts/verify-backup-performance.mjs` | Local measurements recorded below; no remote database |

The timeout is an existing resource-sensitive test behavior also recorded in the earlier blocker report; it is not evidence of a canonical-time regression. The successful isolated and controlled full runs support that classification. Default-concurrency reliability remains an observation; no assertion, timeout or test configuration was weakened. CI should record worker/resource settings and use the controlled command on similarly constrained hosts.

All SQL migration/restore/erase tests and benchmark mutations used fictional data in disposable PGlite. Hosted staging tests, remote audit preflight, type generation, two-browser compatibility and hosted rollback tests are **not executed**, not passed or skipped automated tests.

### Current local benchmark

Timing is milliseconds, memory is Node heap/process RSS including embedded PostgreSQL WebAssembly. These are local observations, not browser or hosted resource forecasts.

| Scenario | Members / services / attendance / giving | JSON bytes | Preview | Restore | Download | Heap / RSS MiB |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Small | 6 / 2 / 12 / 2 | 5,666 | 23 | 25 | 6 | 18 / 316 |
| Normal sample | 150 / 26 / 3,900 / 100 | 998,350 | 1,043 | 1,389 | 214 | 20 / 339 |
| Large sample | 500 / 52 / 26,000 / 1,000 | 6,587,586 | 12,788 | 15,704 | 1,410 | 34 / 477 |

All three scenarios completed. The established script checks recovered attendance count and cleans up only its disposable database; it is not an exhaustive financial reconciliation benchmark (the integration suite compares all backed-up sections). The large restore took approximately 16 seconds without the earlier concurrent benchmark/test load; its variability reinforces the need for hosted capacity tests.

## E. Remaining risks and prerequisites

**Confirmed findings:** canonical-time permissiveness is fixed and locally verified. No missing historical action/entity in the repository chain was identified. The default-concurrency UI timeout remains reproducible on this host; controlled full verification passes. No open demonstrated authorization/data-integrity defect was found in the reviewed paths.

**Unverified hosted behavior:** target/migration history, historical audit inventory, applied SQL parity, actual generated types, RPC schema cache, JWT/profile/RLS behavior, old/new browser sessions, simultaneous writers, transaction cancellation/rollback, network ambiguity, request/response caps, statement timeouts and real workload limits. No approved staging reference, staging frontend configuration, test identities or verified staging baseline was supplied; none was obtained from production credentials. The known production reference must not be repurposed for staging.

**Operational decisions for church/PM:** who may erase/restore/export financial data (currently every active admin); private encrypted storage/retention and recovery ownership for plaintext snapshots; full provider/Auth/Storage/audit disaster recovery; handling legacy contacts that cannot restore into an empty dataset; expected workload/acceptable lock duration; residual two moderate Router package findings from the prior audit. Dependency audit was not rerun or altered by this narrowly scoped task.

Application backups exclude Auth/profiles/audit contents; they are not a complete provider backup. Files near the 20 MiB threshold may exceed normalized server size. Large synchronous restores can hold business-table locks too long for hosted limits. Multi-page exports can observe changes between requests; test their use during concurrent edits rather than assuming a single snapshot. A network timeout does not prove a database rollback: inspect current state/audits before retrying. Do not relax validation, use partial commits, or invent historical payment methods as workarounds.

## F. Staging verification checklist — prepared, not executed

Record operator, date, approved staging reference, release/migration checksums, command results, expected/actual counts and sanitized evidence for each step. Keep backups/logs private and exclude tokens, passwords and personal data from reports. This task permits no remote execution; obtain separate authorization before the operator performs the remote steps.

1. **Isolate the environment.** Designate a separate Supabase project containing schema/fictional fixtures only, a separately configured frontend URL and staging-only URL/publishable key. Create controlled active, inactive and unapproved test identities through approved provisioning. Confirm the production account/project is not selected. Evidence: approved target and environment mapping without secrets. **Stop** if target identity or authorization is uncertain.
2. **Inspect history/schema.** Compare all applied migration versions/checksums and expected objects to the reviewed chain. An empty staging project needs the full prerequisite chain before 005. Existing targets need exact applied SQL inspection, not just matching version labels. **Stop** on drift or if 006 has already been applied with different code; prepare a reviewed forward migration rather than edit/replay its history.
3. **Run the audit preflight read-only.** Use `supabase/operations/revision_ii_audit_preflight.sql` through an authorized database operator. Expect **zero rows**, including on a target already carrying Revision II. Save sanitized results and constraint definitions. Any unsupported historical event, missing table/constraint or unexplained mismatch **blocks staging approval**. Preserve every audit row.
4. **Apply only authorized pending schema.** After independent target/history/preflight approval, install reviewed **005 → 006 → 007** if absent, respecting prerequisite migrations. No CLI seed/reset, credential retrieval or production target. If already applied, verify definitions instead of rerunning. Compare protected/business/audit baseline counts; 005 intentionally adds the church-settings singleton and nullable method, never fabricates methods or deletes business data. **Stop** on a failed migration or unexpected mutation.
5. **Generate staging public types.** Use the installed CLI's supported project-scoped generation against the verified staging reference; inspect output, compare Giving method/legacy and v2 signatures, run typecheck/build and freeze the matching frontend artifact. Preserve unrelated local work. Evidence: generated diff and build output. **Stop** on contract mismatch; do not treat pending handwritten declarations as independent parity evidence.
6. **Exercise actual HTTP authorization.** Test all Revision II RPCs using anonymous, inactive, unapproved and active test sessions: Dashboard, Report, settings save/read, Backup, Preview, Restore, Erase, Giving v2 and Export. Check direct tables/RLS, profile deactivation with an existing token, function owner/search path/EXECUTE grants and unexposed private helpers. Log status/error class only, not JWTs. **Stop immediately** on protected reads/writes by any denied actor.
7. **Keep old and new Giving clients open together.** Use an actual pre-005 frontend artifact and the candidate against staging only. Verify legacy create produces NULL, v2 requires an explicit approved method, and a later legacy edit preserves a recorded v2 method. Check stale revision and retry behavior; lists, reports and CSV/PDF must show unknown methods as Not recorded. Record browser versions/build IDs and actual requests without tokens. **Stop** on missing/ambiguous RPCs, guessed methods or silent method loss.
8. **Verify snapshot, merge and rollback.** Download/parse/preview a fixture snapshot with canonical times; merge twice (identical records skip), reject identity/pair conflicts, broken links, malformed metadata, noncanonical times and financial overprecision without changes. Test optional profile preserve/replace/stale revision. On a disposable staging dataset only, inject a controlled audit failure and verify full rollback, then remove the test hook under approved change control; compare audits/counts/totals. Exercise concurrent writes and request cancellation. **Stop** on partial writes, overwrite, failed rollback or audit inconsistency.
9. **Verify erase/recovery using fictional records only.** Capture a verified snapshot and protected-row baseline; incorrect confirmation/cancel must do nothing. Correct confirmation empties only four business tables. All Auth identities, profiles, settings, five fixed groups and previous audits must survive, with one successful erase summary. Restore the snapshot, then call actual Dashboard and Backup as the same active admin; compare all recovered sections/counts/totals and verify anonymous denial again. **Stop** on any lost identity/access, unexpected deletion or failed recovery.
10. **Check UI and reconciled results.** Desktop/mobile Dashboard, selected-month Reports, Settings profile preview/revision controls, attendance and filtered Unicode CSV/PDF exports must agree with saved fictional data. Suggested clean January fixture: two members added in January, two past services, attendance counts 2 and 1; Cash Tithe 12.34, GCash Offering 20.00, legacy unknown-method Love Gift 5.00. Expect 2 services, average 1.5, 2 new members, total 37.34, method totals 12.34/20.00/5.00 and distinct-service attendee counts 2/1. Reset/rebaseline fictional fixtures after intentional compatibility edits. Reconcile audit events and financial totals, not just row counts. **Stop** on unexplained differences.
11. **Verify capacity and sign off.** Use approved expected/large fictional workloads to measure browser memory, request/response size, statement timeout, lock duration, failure/cancellation and recovery under actual gateway settings. Document supported operational envelope; 20 MiB/50,000 rows are rejection ceilings only. Assign all risk/recovery owners. Record results as Passed/Failed/Not executed, with independent reviewer approval. Any unauthorized access, unexplained loss, audit inconsistency, migration mismatch or failed rollback **blocks staging approval**. Hosted staging success still does not lift the production HOLD.

## G. Recommendation

**READY FOR STAGING REVIEW. Production deployment remains HOLD.**

The code correction and local evidence are ready for independent review. Designate/authorize the isolated target and complete the checklist before claiming hosted verification. Production approval requires a separate explicit PM/church decision; no deployment permission is implied here.
