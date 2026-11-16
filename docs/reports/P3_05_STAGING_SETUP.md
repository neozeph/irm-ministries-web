# P3-05 — Staging Target Verification and Setup

Follow-up: [P3-06](P3_06_STAGING_ACCEPTANCE.md) subsequently configures/deploys the staging function and performs owned-fixture acceptance under the user's later authorization for the whole staging process. Its pending items and current fixture counts supersede the pre-execution observations below.

November 15, 2026 (Asia/Manila). **Database initialization subsequently approved and completed on staging only.** See [execution and postflight evidence](P3_05_STAGING_DATABASE_EXECUTION.md). No frontend/Edge deployment or account setup was performed. Production remains HOLD. Initial observations and the prepared plan below describe the pre-execution state.

## Verified target

| Item | Observed value |
| --- | --- |
| Project | `irm-ministries-staging` |
| Reference | `afzxkbamwjmrvnhgfozs` |
| Dashboard | https://supabase.com/dashboard/project/afzxkbamwjmrvnhgfozs |
| Region/status | `ap-northeast-2` (Seoul), `ACTIVE_HEALTHY` |
| PostgreSQL | 17, provider version `17.11.0.019` |
| Public base tables | 0 |
| Auth users | 0 |
| Applied repository migrations | None |

Verified through CLI project metadata, explicitly targeted migration listing and a read-only query returning counts only. No account identities, database passwords, API keys or session tokens were requested or printed. The existing project was only visible in account metadata; its database was not queried. No project link or existing environment file was changed. CLI migration inspection initializes its managed login role; no application schema migration or account operation was requested.

## Local staging launcher

- `.env.staging.example` contains the verified staging URL and a publishable-key placeholder. `.env.staging.local` remains ignored.
- `npm run dev:staging` uses `scripts/dev-staging.mjs`. It reads only `.env.staging.local`, refuses another project URL and secret/service-role key formats, disables shared Vite env-file loading, and defines the two Supabase client values explicitly.
- Fixed local origin: `http://localhost:5173`; strict port avoids silently changing callback origins or reusing another server. `localhost` is not interchangeable with `127.0.0.1` for origin checks.
- The launcher accepts `--check-config` to validate without opening a server. It prints only target/origin, never a key. Actual staging-browser startup remains pending the staging publishable key and backend setup.
- Node 24 is required, matching the repository engine. No dependency/version or lockfile update was needed.

After backend setup, copy `.env.staging.example` to `.env.staging.local` and insert only this staging project's publishable key through a local trusted editing step. Never put service-role credentials or the database password in browser env files. Existing `.env.local` remains unchanged.

Local tests were observed failing before the launcher existed, then **3/3 passed**. They cover approved target with a conflicting shared env, rejection of another target and rejection/non-disclosure of a fictional secret key. `npm run typecheck` passed. These are guard tests, not hosted acceptance. The previous 345-unit/19-browser clean Linux evidence remains in P3-04; those full suites were not rerun merely for this launcher preparation.

## Approved database action (subsequently executed)

The successful dry run on **only `afzxkbamwjmrvnhgfozs`** lists all **12 repository migrations**. This is an empty project, so migrations through 008 must establish the baseline before 009–010 can run. No historical migration would be replayed into the existing project.

The exact files and SHA-256 hashes are frozen in [P3_05_STAGING_MIGRATIONS.sha256](P3_05_STAGING_MIGRATIONS.sha256). They establish profiles/categories/members/auditing, password-only active-admin policy, membership/attendance/Giving/reporting/settings contracts, backup/restore/export APIs, dashboard refinements, User Management and the acceptance-race correction. Creation of the approved category lookup rows is part of the foundation migration, not an invitation or sample-person seed.

Prepared application command, subsequently executed after the user's explicit approval:

```sh
npx supabase db push --remote=afzxkbamwjmrvnhgfozs --skip-vault --yes
```

Before execution, recheck hashes, target identity/counts and dry-run history. Stop on source drift, unexpected data, migration drift, extra migrations, seeds/roles or any target mismatch. Do not add `--include-seed`, `--include-roles`, `--include-all`, a reset or a production target. Dry-run output explicitly reports no seeds or custom roles; vault updates are skipped.

This initializes application functions including privileged restore/erase definitions, but does **not** invoke backup/restore/erase, bootstrap an operator, create/invite/activate/deactivate accounts, alter provider MFA settings, deploy the frontend or Edge Function, or change production.

P3-04 explicitly states: “Do not infer authorization to apply migrations 009–010, configure/deploy the Edge Function, designate an operator or invite accounts.” After the concrete 12-file action was presented, the user explicitly approved database initialization on this staging target. That authorization does not include Edge/frontend deployment or account provisioning. See the execution record above.

After approved initialization, verify migration history through 010 and inspect grants with `supabase/operations/verify_user_management.sql`. Expected capabilities are anonymous list false, authenticated callable true with runtime approval enforcement, browser management false, trusted management true, broad profile read/write false and operator table read false. Operator designation count should remain zero until a separately reviewed bootstrap.

## Remaining staging sequence

1. Apply the specifically approved database baseline and verify schema/grants, with no real data or provider-account operations.
2. Review/deploy only `user-management` to this project with gateway verification retained. Proposed test configuration: origin `http://localhost:5173`, callback `http://localhost:5173/admin/setup`, invitation lifetime 3600 seconds and resend cooldown 60 seconds. These are proposed staging values, not production defaults. Provider credentials stay server-only; do not retrieve production credentials.
3. Confirm staging Auth redirects, invitation-only setup, controlled test mailbox/mail sink and operator identity before configuring them. No real administrator account is to be used for acceptance. Existing bootstrap scripts require a verified Auth identity and do not create one automatically.
4. Test real identity verification, ordinary-admin denial, inactive access, separate invitation acceptance/activation, resend/acceptance race, stale/idempotent/rate-limited commands, provider/database uncertainty and retained-token denial after deactivation. Use real separate PostgreSQL connections for concurrency. No safety bypass solely to hit an otherwise unreachable final-admin branch.
5. Follow P3-03's reconciliation procedure on uncertainty. Preserve evidence; do not blindly retry, reset the database, delete/recreate identities or rotate the operator. Each cleanup/repair must be bounded to identified disposable test artifacts and approved separately.
6. Record staging results and remaining failures for PM review. Keep hosted GitHub CI/artifact-upload evidence separate from Supabase acceptance. No staging success automatically authorizes production release.

No schema rollback/reset is prepared for blind use. If initialization fails, stop and inspect the applied migration history before proposing a specific repair. No staged/committed or unrelated work was discarded.
