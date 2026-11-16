# Revision II final deployment-readiness review

Subsequent scoped authorization: migrations 005?007 were applied to the existing project after explicit user approval. See the [database execution record](REVISION_II_DEPLOYMENT.md). Public types were regenerated and existing accounts/business records preserved. This report retains its earlier evidence and staging limits; frontend deployment and hosted restore/erase were not performed, and full release certification remains HOLD.


Reviewed November 11, 2026 (Asia/Manila). **Decision: HOLD / not approved for production deployment.**

Subsequent final-review preparation: see [staging verification evidence and checklist](REVISION_II_STAGING_VERIFICATION.md). Canonical HH:MM:SS backup times are now enforced, audit constraint history/preflight is covered, and the release test proves authenticated Dashboard/Backup access after erase/restore. Hosted staging is **not verified**; production HOLD remains. Prior test counts below describe earlier review stages.

## Blocker resolution candidate — subsequent implementation

The [blocker resolution report](REVISION_II_BLOCKER_RESOLUTION_REPORT.md) records local corrections to raw amount validation, strict backup metadata/record validation, and additive Giving RPC compatibility. Final verification: **194 tests / 50 files passed**, TypeScript passed, production build passed; Vite patched to 6.4.5, two moderate Router package findings remain. All backend destructive tests used disposable local PostgreSQL only. Production remains untouched and **HOLD** until independent PM approval.

The original findings below are retained as historical review evidence; their old line references and descriptions describe the pre-fix candidate. Local pending method types are now corrected, but official target-schema type generation/parity, PostgREST/JWT and two-client rollout checks, hosted performance/timeout limits and risk acceptance remain release gates. A local ~30-second large restore makes hosted workload verification necessary; passing unit tests does not resolve that gate.

This review does not authorize deployment, restore, erase, production writes, or approval bypasses. Application code and migrations were not changed during the original review; the subsequent candidate changes are separately documented above. The handoff requested as `setup/REVISION_II_DEPLOYMENT.md` is located at `docs/setup/REVISION_II_DEPLOYMENT.md`.

## Findings requiring resolution

| Priority | Finding | Evidence and required action |
| --- | --- | --- |
| High — release blocker | Restore rounds monetary input before checking its precision. | Migration 006 line 28 calls `jsonb_populate_record` against `giving_records.amount numeric(12,2)`. The line 41 precision check therefore inspects an already-rounded value. A local preview accepted a new receipt with raw amount `12.345`; typed normalization returned `12.35`. Validate the raw JSON amount/type/range/precision before coercion. Add regression tests that reject overprecision without modifying any record. |
| Medium — release blocker for privileged restore | Required backup identity/version checks are not null-safe; export timestamp is not validated server-side. | Migration 006 line 14 uses `<>`, so missing format/version produces SQL NULL rather than rejection. Local previews accepted both missing fields and `exportedAt: "not-a-timestamp"`. Frontend validation rejects these, but a direct authenticated RPC bypasses the frontend. Require explicit object/string/type checks and null-safe exact comparisons; validate a finite timestamp. Test the server boundary directly. |
| High — release coordination gate | Migration 005 breaks old Giving clients, and the new frontend requires the new schema. | It drops the seven-argument `save_giving` function and installs an eight-argument contract requiring Giving Method. Old tabs omit the method and fail. New Dashboard/Reports/Settings/export RPCs do not exist before migration. Choose an approved maintenance/write-pause window with old-client reload, or implement/test backward compatibility. Do not migrate, spend time building, then leave old Giving clients live. |
| Required release gate | Pending TypeScript declarations are not a generated target-schema contract. | `src/types/database.generated.ts` is explicitly marked pending and includes new RPC Args, but Giving Row/Insert/Update and save return types still omit `giving_method`. Current APIs cast RPC JSON, so passing TypeScript does not independently prove schema parity. Generate public types from an isolated target-schema environment, review them and build the release before production deployment; verify/regenerate against hosted schema after deployment. |

These defects do not demonstrate an administrator-authorization bypass. They do prevent final sign-off for a trustworthy restore/recovery workflow. No proposed fix was silently applied during this review.

## Verified controls and limits

- All new public RPCs explicitly check the current `private.is_active_admin()` helper. That helper uses `auth.uid()` plus an active internal profile; it does not trust user-editable metadata. Browser roles cannot provision profiles.
- New privileged RPCs are SECURITY DEFINER with an empty pinned search path. Tables/types are schema-qualified. Restore table names come from a fixed server-side mapping and payloads are bound parameters, not interpolated SQL.
- Local catalog inspection confirmed anonymous EXECUTE is denied and authenticated EXECUTE is granted on backup/preview/restore/erase. Authenticated access is not itself administrator approval: the function's internal check remains essential. Unapproved and inactive users were rejected by the preview; unapproved backup was rejected; protected RLS reads returned zero rows for an unapproved account.
- Restore takes table locks, repeats preview validation under those locks, rejects reported conflicts, and inserts with `ON CONFLICT(id) DO NOTHING`. Changed existing member data was flagged as a conflict in the local probe. It does not silently update existing application rows. Church profile replacement is an explicit exception: the optional checkbox/flag plus current profile revision permits replacement; add a visible old/new profile comparison before operational use.
- Erase's deletion list contains only giving_records, service_attendance, services and members, in FK-safe order. It does not delete Auth users, profiles, church_settings, member_categories or audit_logs. The exact phrase and current administrator approval are checked before locking/deleting. Typed phrases are accident protection, not independent authorization or fresh reauthentication.
- Audit insertion runs in the same SQL operation as restore/erase; errors are not swallowed. Existing giving triggers append per-receipt changes, and the final operation appends restore counts/erase counts with actor and timestamp. The append-only audit trigger remains installed. Existing records are not made writable through new public audit/profile grants.
- The RPC operations are atomic database statements: an uncaught validation, FK, profile-revision or audit error rolls back that operation. Each migration separately uses BEGIN/COMMIT. **The whole three-file release is not one all-or-nothing transaction.** A successful 005 can remain installed if 006 fails.
- Current browser code uses only the project URL and publishable key. Source references and compiled-JavaScript pattern/JWT-role scans found no service-role or secret-key credential. No real environment files or broad secrets were retrieved. This is a source/build check, not proof about every hosting-provider environment setting.
- Backup JSON intentionally excludes Auth users, administrator profiles, credentials and audit contents. Application identifiers/FKs are necessary for restore. Downloaded files contain private member/financial information; they are not encrypted or authenticated/signed by this implementation.

## Hosted preflight — read only

Target: `ypkqhakxndqtmnfwdwqa`, identified by the CLI as production.

| Item | Observed |
| --- | --- |
| Applied migration versions | Through `20261111000400`; 005–007 remain pending |
| Members | 6 |
| Profiles / active profiles / Auth users | 1 / 1 / 1 |
| Services / attendance rows / giving receipts | 1 / 4 / 1 |
| Legacy incompatible member contacts | 0 |
| Non-finite member dates/timestamps | 0 |
| Existing protected tables | RLS enabled; anonymous SELECT denied; direct authenticated DELETE denied |

These are observations, not a fixture to reset to. Attendance increased since the previous preflight; preserve legitimate administrator activity. No production RPC, backup export, restore, erase, DDL or DML was executed in this review. The only hosted call was a read-only metadata/count query.

## Final deployment checklist

### 1. Close findings and obtain approvals

- [ ] Correct the raw-amount and null-safe metadata validation defects in 006; review the resulting diff and migration hashes.
- [ ] Add direct-RPC regression cases for missing/null/wrong format/version, invalid timestamps, raw overprecision, missing required fields, alternate representations of duplicate service/attendance pairs and legacy data.
- [ ] In a separately authorized isolated clone, verify inactive/unapproved denial for **each** privileged RPC, mid-operation audit failure rollback, stale optional-profile revision rollback, concurrent-write conflicts and full recovery after erase. No production erase is a smoke test.
- [ ] Confirm the intended administrator list. Obtain church owner approval that **every active administrator** may view financial backups, restore and erase all application records, or revise the authorization scope before deployment.
- [ ] Obtain explicit approval to deploy the corrected 005–007 privileged capabilities to this named production project. Previous approval rejection remains in force; this review is not authorization.
- [ ] Approve a coordinated maintenance/release window or tested compatibility strategy, release artifact and rollback owner. Verify both old/new Giving HTTP contracts and schema-cache refresh in isolation before relying on the additive compatibility strategy.
- [ ] Confirm initial church name/address and the operator who will enter the real pastor name. Migration 005 inserts one configuration row; pastor is initially blank.
- [ ] Record an infrastructure/database recovery point, owner, retention, acceptable data-loss window and recovery-time target. Verify an isolated restore. The new application JSON backup RPC does not exist before this release and cannot be the only pre-migration safeguard.
- [ ] Vite is patched to 6.4.5. Resolve or explicitly risk-accept the two remaining moderate Router package findings after assessing deployment exposure (see blocker report). Do not force a major dependency update as part of an unreviewed deployment.

### 2. Freeze a compatible release

- [ ] Install corrected migrations into an approved isolated target-schema environment; generate and review actual public TypeScript types there.
- [ ] Run the complete automated suite, strict TypeScript checks and production build on that exact release. Freeze frontend artifact and migration checksums together.
- [ ] Include rejection/compatibility tests; the earlier 130 passing tests did not catch the reproduced validation defects.
- [ ] Record public environment variables only. Inspect the built artifact for secret/service-role credentials and verify hosting configuration separately.

### 3. Migration execution order — only after explicit authorization

| Order | File | Expected database changes |
| --- | --- | --- |
| 1 | `20261111000500_reporting_settings.sql` | Add nullable giving_method; retain all historical receipt values and mark unknown method NULL. Retain legacy save_giving (unknown method on legacy creates; preserve method on edits); add save_giving_v2 requiring an approved method for new clients. Create RLS-protected church_settings and insert exactly one approved singleton configuration row. Expand audit action/entity constraints; create scoped settings/analytics functions. |
| 2 | `20261111000600_backup_restore.sql` | Install corrected guarded backup/preview/merge-restore/erase functions and EXECUTE grants. **Do not invoke restore or erase.** Function installation itself deletes no application rows. |
| 3 | `20261111000700_filtered_exports.sql` | Install authorized, filtered, bounded export RPC and grant. No member/service/attendance/giving seed or mutation is expected merely from installation. |

- [ ] Reconfirm target project/environment and latest preservation counts. Check for schema drift, changed default function privileges and the exact current applied migration list.
- [ ] Run an authorized dry run. It must list only the reviewed 005, 006 and 007 files, with no unrelated pending migration, CLI seed, role or vault changes. Distinguish "no CLI seed" from the **intentional singleton INSERT inside 005**.
- [ ] Apply in chronological order during the approved coordinated window. Record per-file success/commit; stop on a failure and inspect actual state before deciding recovery. Do not repeatedly rerun or manually repair migration history blindly.
- [ ] Check function ownership, SECURITY DEFINER flags, pinned search paths, actual EXECUTE ACLs, church_settings RLS and active-administrator checks in the hosted target. Verify RLS/helper/profile/audit protections remain intact.
- [ ] Refresh PostgREST schema metadata as needed through the supported deployment process; verify the eight-argument RPC is discoverable before opening writes.
- [ ] Verify preservation counts, old receipt fields and historical method=NULL. Verify exactly one new settings row. Account/profile/group/audit identities must persist.
- [ ] Verify generated hosted types against the tested target contract; deploy the matching frontend artifact and force/recommend reload of old clients. Reopen writes only after compatibility smoke checks.

### 4. Rollback and recovery

- [ ] Preserve pre-release database backup plus prior frontend artifact. Assign one operator to coordinate rollback/forward repair.
- [ ] For a failed migration, inspect both schema and migration history: earlier files may already have committed. Leave writes paused while assessing a reviewed corrective migration.
- [ ] The retained legacy save_giving supports previous Giving clients during frontend rollback; verify the old/new HTTP contract in staging first. Use reviewed forward SQL for schema corrections. Do not invent historical methods or drop the new column/settings data to force compatibility.
- [ ] Emergency capability suspension should revoke privileged restore/erase EXECUTE and disable their UI through an approved corrective change; it is not permission to execute them.
- [ ] A committed erase is not undone by rolling back the application. Recovery requires a verified application backup or infrastructure restore into an isolated environment first. App backups exclude Auth/profile/audit recovery and are not a substitute for full database recovery.
- [ ] Merge restore deliberately rejects conflicting identities; it is not a historical overwrite/point-in-time rollback tool. Legacy incompatible contacts and oversized backup files need an approved recovery path before relying on erase at that scale.
- [ ] After an ambiguous timeout/network failure, check actual counts/audit state before retrying; do not assume the transaction failed or repeat erase automatically.

### 5. Post-deployment smoke tests

- [ ] Verify anonymous access denial and authenticated-but-unapproved/inactive denial using controlled accounts. Do not change the sole real administrator merely to test denial.
- [ ] Sign in as the approved administrator; navigate without repeated checking/flicker. Verify refresh, expiry, sign-out and private-cache clearing.
- [ ] Check Dashboard and selected-month Reports against known records: Services Held, zero-service average, distinct-service attendee rankings, giving totals/type/method breakdown and historical Not recorded.
- [ ] Confirm new Giving saves require a real method and preserve old receipt values. Perform any production receipt edits only with specific intended business authorization; use staging fixtures for routine tests.
- [ ] Check service date heading, confirmed checkbox counts, service isolation and scoped CSV/PDF exports. Exported filters/periods, amounts, Unicode names and filenames must match the UI.
- [ ] Verify approved church settings load/save and stale revision denial. Enter the pastor only from approved real information.
- [ ] Download a backup only to approved private storage; verify version, relationships and absence of Auth/profile/credential/audit contents. Observe the append-only backup audit event.
- [ ] Preview a known-valid backup without executing it; inspect counts/conflicts. Cancel restore and erase dialogs and verify no data changes. The erased-data recovery/rollback drill belongs only in an independently authorized isolated clone.
- [ ] Check logs/errors for exposed personal information/secrets, regressions, privilege failures, large-backup latency and lock contention. Do not inspect credentials as part of smoke testing.

## Original review evidence and remaining concerns (historical)

Fresh review evidence: local migration application/catalog/preview probes, read-only hosted metadata/counts, compiled credential-pattern scan, current npm audit, successful production build and strict TypeScript checks. Missing format/version, bad exportedAt and amount coercion were reproduced using preview only. **No restore or erase function was invoked in any environment during this review.**

The prior full suite had 130 passing tests across 47 files; it was not rerun wholesale here because it contains destructive-operation fixture tests. Its conflict/account-preservation checks provide historical evidence, not a new exhaustive failure-injection or concurrency verification. This review added no production implementation changes.

Further operational concerns: application-wide erase authority is broad for every approved administrator; a typed phrase is not step-up authentication. Backup files are sensitive plaintext; approve secure storage/retention. Backend backup/preview work is not streamed, and validation contains repeated scans; verify realistic payload/row limits and server timeouts before use at scale. Optional church-profile restore currently lacks a visible before/after field comparison. Existing dependency advisories need tracked disposition. Hosted Auth configuration and provider backup/recovery guarantees were not altered or independently certified by this review.

**Next decision:** resolve the blockers, complete the checklist gates and request explicit deployment authorization. Do not deploy the currently reviewed files as-is.
