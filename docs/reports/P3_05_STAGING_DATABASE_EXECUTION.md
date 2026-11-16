# P3-05 — Staging Database Initialization

Follow-up: the user's later authorization for the whole staging process is recorded in [P3-06](P3_06_STAGING_ACCEPTANCE.md). This report remains the earlier database-only execution record.

November 15, 2026 (Asia/Manila). **All 12 approved migrations applied and baseline checks passed on staging only. Full staging acceptance remains pending. Production remains HOLD.**

## Authorization and target

The user explicitly approved the concrete 12-migration plan in `P3_05_STAGING_SETUP.md`: “Ok proceed to that but safely.” Scope was database initialization and read-only verification, not Edge/frontend deployment, account creation or operator designation.

- Target: `irm-ministries-staging`, reference `afzxkbamwjmrvnhgfozs`, region `ap-northeast-2`.
- Rechecked project identity through account metadata. All database commands explicitly used this reference; no workspace project link was created or changed.
- Before execution: zero public tables, zero Auth users and an empty migration history.
- All 12 migration files matched [the approved SHA-256 manifest](P3_05_STAGING_MIGRATIONS.sha256) before and after execution.
- Final preflight dry run listed exactly those 12 files, no seeds or custom roles. Vault updates were explicitly skipped.

The existing project's database was not queried or changed. Its identity was visible only in account-level project metadata. No credentials, account identities or business records were printed.

## Execution and connection recovery

Executed:

```sh
npx supabase db push --remote=afzxkbamwjmrvnhgfozs --skip-vault --yes
```

The first attempt failed while connecting to the staging pooler, with `DbConnectError` and an unexpectedly terminated connection. Before retrying, an independent read-only query confirmed zero public tables, zero Auth users and no migration-history table. No migration had been applied.

One controlled retry of the same approved command succeeded, exit 0. It applied all 12 files from the manifest through `20261115001000_preserve_invitation_acceptance.sql`. No reset, migration-history repair, rollback, safety bypass, seed, custom-role or vault operation was used.

The CLI reports its target's environment as `unverified`; project identity was therefore established from the user-supplied reference and separately checked metadata, not inferred from a generic CLI environment label. CLI-managed login-role initialization is distinct from application account creation.

## Read-only postflight evidence

Migration listing showed all 12 local versions matching remote versions. The final dry run returned `upToDate: true`, `migrations: []`, `seeds: []`, `roles: []`.

Executed the added reproducible [baseline verification query](../../supabase/operations/verify_staging_baseline.sql):

```sh
npx supabase db query --remote=afzxkbamwjmrvnhgfozs --read-only --file supabase/operations/verify_staging_baseline.sql --output json
```

| Check | Actual result |
| --- | --- |
| Migration count | 12, exact approved versions through 010 |
| Public tables | 8 |
| Public tables without RLS | 0 |
| Anonymous account-list execution | Denied by grant |
| Authenticated account-list execution | Callable; active approval still checked inside the function |
| Browser management/completion RPC execution | Both denied by grant |
| Service-role management/completion RPC execution | Both callable |
| Broad authenticated profile read/write | Both denied by grant |
| Authenticated operator-table read | Denied by grant |
| Acceptance-preservation branch in installed completion function | Present |
| Auth users / application profiles / operator designations | 0 / 0 / 0 |
| Invitations / management operations | 0 / 0 |
| Members / services / attendance / Giving records | 0 / 0 / 0 / 0 |
| Predefined category lookup rows | 5, created by the approved foundation migration |

These checks establish the installed baseline and capability grants. They do not prove all hosted authorization paths, provider identity verification, invitation delivery, activation/session behavior or genuine concurrent transaction scheduling. Those remain acceptance tests.

Restore/erase API definitions were installed as part of the approved baseline but **never invoked**. No operator was bootstrapped and no account was created, invited, activated or deactivated. No provider MFA or other Auth setting was changed. No frontend or Edge Function was deployed. The staged local launcher has not been connected to a real session.

## Repository changes and next step

Added `supabase/operations/verify_staging_baseline.sql`, this execution record and status links in the setup/current database/project/security documentation. Application code, tests, migration contents and dependencies were not changed during this execution task. No full local test rerun is claimed for documentation and a read-only SQL query; the query itself executed successfully against staging. No staging/commit, reset, stash, clean or unrelated-work discard occurred.

Next: review/configure and deploy only the staging `user-management` Edge Function, retain gateway verification, then separately prepare controlled test identities and Auth redirects before real acceptance. No further remote writes are authorized by this database-initialization record. Production release and hosted GitHub CI remain separate gates.
