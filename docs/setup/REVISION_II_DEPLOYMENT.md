# Revision II deployment handoff

## Authorized database execution — November 11, 2026

**Migrations 005–007 are now applied to `ypkqhakxndqtmnfwdwqa`.** The user explicitly approved applying these reviewed migrations after being told the target, preservation scope and privileged-function installation. This covered schema migration and verification only. No frontend deployment, Auth change, restore, erase or business-record edit was authorized or executed. Broader release certification remains **HOLD**. The preparation notes below are historical; do not rerun already-applied migrations.

- Confirmed the named target and migration history through 004. Read-only audit preflight returned **zero violations**; no incompatible legacy mobiles were found.
- `npx.cmd supabase db push --remote=ypkqhakxndqtmnfwdwqa --skip-vault --dry-run` listed exactly 005, 006 and 007, no seeds/roles. The same command without `--dry-run`, with `--yes`, applied all three in order. Subsequent migration history confirms all versions. Applied SQL files are now immutable; use forward migrations for corrections.
- Before/after counts matched: **6 members, 1 profile, 1 active admin, 1 Auth user, 1 service, 4 attendance rows, 1 giving receipt, 5 groups, 16 audit entries**. Aggregate fingerprints matched for complete member/service/attendance records, preexisting giving fields, profile identity/approval, Auth user IDs, groups and prior audit IDs. Giving total remained PHP 500; the new method remains NULL/unknown.
- Initialized one church-settings row as specified by 005, with pastor unconfigured. No real pastor name or historical payment method was invented.
- Read-only smoke check under the authenticated database role using the existing active profile claim returned: active approval true, Dashboard members 6, Reports contract present, Settings visible row count 1, historical methods unknown true. The transaction explicitly rolled back. This verifies SQL-role behavior, not a signed browser/JWT session.
- Actual anonymous REST requests for Dashboard, Reports and Settings returned **401 / 42501**, replacing missing-resource 404s while preserving denial. No secret/service-role credentials or browser sessions were retrieved.
- Generated public types with `npx.cmd supabase gen types --remote=ypkqhakxndqtmnfwdwqa --schema public`, checked expected contracts and replaced pending declarations in `src/types/database.generated.ts`.
- `npm.cmd run typecheck` and `npm.cmd run build` passed. `npm.cmd test -- --reporter=verbose --maxWorkers=2`: **234 passed across 51 files**, no failures, 39.74 seconds. Destructive fixture tests used disposable local databases only.

One CLI probe rejected a multi-statement script with `--read-only`; another read-only management-role probe could not execute the private helper. Both failed without record changes. The successful smoke probe used explicit `BEGIN READ ONLY`, the authenticated database role and `ROLLBACK`; no privileges were changed and no backup/restore/erase was invoked.

| Applied file | SHA-256 |
| --- | --- |
| `20261111000500_reporting_settings.sql` | `00d3bc03b18c1865f836d41b7be1acc14ce734fb578e611c8589d7363afcdfd6` |
| `20261111000600_backup_restore.sql` | `94d153608cd0197c816a0fc85acf5ff0e6d10cb1ac6f8d67e55e31ee9412230a` |
| `20261111000700_filtered_exports.sql` | `b46fc4e4296180c6cc0c8cd33e56cd907995981ba25a2675b820d5d98c901158d` |

Remaining manual check: refresh the already-running local frontend while signed in and open Dashboard, Reports and Settings. Hosted restore/erase, actual old/new browser compatibility, workload limits and full release certification remain unverified; no production destructive smoke tests are authorized.

## Historical preparation handoff and remaining release gates

**HOLD — do not execute the commands below without independent project manager review and explicit deployment authorization.** Local fixes and verification are recorded in the [blocker resolution report](REVISION_II_BLOCKER_RESOLUTION_REPORT.md). The [final deployment-readiness checklist](REVISION_II_READINESS_REVIEW.md) remains the release gate. This handoff is not deployment approval.

Production target: project `ypkqhakxndqtmnfwdwqa`. Deployment is pending approval because migration 006 installs privileged restore and erase capabilities. Do not deploy the new frontend against the old schema: dashboard/report/settings RPCs and Giving Method are new contracts.

The [final review and staging verification plan](REVISION_II_STAGING_VERIFICATION.md) records canonical backup-time validation, the read-only audit preflight, recovery usability tests and required hosted evidence. This preparation task authorizes **no remote migration, staging execution or deployment**. An isolated staging target must be designated and separately authorized; do not use the production reference above. Before 005, the audit preflight must return zero unsupported historical values. If 006 already exists with different SQL, stop and prepare an approved forward migration rather than replaying this edited pending file.

Review these local migrations:

- `20261111000500_reporting_settings.sql`: adds nullable giving_method, preserves the original seven-argument save_giving for old tabs, and adds save_giving_v2 requiring an explicit method for new clients; church singleton and shared analytics. Legacy creates have unknown method and edits preserve known methods. Do not retire the original RPC without a separately approved rollout.
- `20261111000600_backup_restore.sql`: active-admin-only application snapshot, validated preview, merge-only transactional restore and typed-confirmation erase. Accounts/profiles/settings/groups/audit persist. Installing functions does not call them.
- `20261111000700_filtered_exports.sql`: active-admin-only filtered/batched/audited export rows.

Only after explicit approval, run from the project directory using the existing CLI login (no broad secrets):

```powershell
npx.cmd supabase db push --remote=ypkqhakxndqtmnfwdwqa --skip-vault --dry-run
npx.cmd supabase db push --remote=ypkqhakxndqtmnfwdwqa --skip-vault --yes
```

Dry run must list only the reviewed pending migrations, with no CLI seed files or unrelated role changes (005 intentionally initializes one church-settings singleton). Recheck latest hosted counts before/after; preflight was 6 members, 1 profile/Auth user, 1 service, 2 attendance rows, 1 giving receipt. Other administrators may add records meanwhile; never treat legitimate count changes as authorization to delete anything.

Regenerate public TypeScript types from the deployed schema using `supabase gen types --remote=ypkqhakxndqtmnfwdwqa --schema public`; replace the pending declarations only after validating output. Run complete tests, TypeScript and build. Verify RLS/anonymous denial and current active administrator profile. Then deploy the matching frontend.

Signed-in checks: load Dashboard/Reports; select a month; confirm existing receipt shows Not recorded; explicitly choose a real method on future receipt saves; save approved church profile; open a service/check attendance; export filtered CSV/PDF. Download backup only to private storage. Verify restore/erase in an isolated development clone, never by erasing production data.

Restore never overwrites records. A conflict requires investigation or restoring to an isolated empty application dataset. This file authorizes no execution of restore/erase; those require the in-app explicit confirmations and intended operator action.

## Candidate release checklist

- [ ] PM independently approves privileged RPC deployment, all-active-admin erase authority, backup custody/recovery and remaining Router advisory risk; never infer authorization from local tests.
- [ ] Verify migration history: these candidate edits are only for pending IDs. If a target already applied 005/006, prepare reviewed forward migrations instead.
- [ ] Test an authorized isolated target first: full chain, generated schema types, active/inactive/unapproved/anonymous HTTP calls, old and new Giving clients together, valid/conflicting restores and atomic audited erase using disposable data.
- [ ] Establish approved workload and measure actual payload/statement/gateway limits. The local 26,000-attendance sample needed ~30 seconds to restore; 20 MiB/50,000 rows are validation ceilings, not safe hosted throughput promises.
- [ ] Obtain a secure verified recovery point and confirm provider/Auth/Storage recovery ownership. Application JSON excludes Auth/accounts and audit history. Verify legacy contacts can restore into an empty isolated dataset before any intended erase.
- [ ] After explicit approval, apply **005 → 006 → 007**, verify historical giving methods remain NULL, prior business records/accounts/profiles/groups/audits persist, and the initialized settings singleton is approved. No seed/restore/erase calls belong in this release.
- [ ] Verify PostgREST schema cache, generated method/RPC type parity and tests/build; switch the matching frontend only after schema checks. Notify administrators to reload. Keep the legacy RPC through the reviewed compatibility interval.
- [ ] Smoke-test Dashboard/Reports, distinct-service counts, Giving methods/unknown totals, attendance, profile revision checks and filtered exports. Test restore/erase only in isolation. Production smoke tests do not authorize sample writes or destructive operations.
- [ ] If release fails, pause use, inspect state/audit and roll back frontend or use reviewed forward SQL. Preserve additive method data and audits; never blindly drop columns or treat a timeout as evidence that a transaction failed.
