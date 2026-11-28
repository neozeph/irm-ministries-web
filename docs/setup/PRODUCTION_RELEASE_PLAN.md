# Production release plan

Current status: see [the November 28 launch checklist](LAUNCH_STATUS.md). The staging Vercel app is now live, and improvement specs 017–018 record subsequent staging database/Auth work. The preparation notes below retain their November 20 context; production inventory and approval remain separate.

November 20, 2026. **Preparation only. Production remains HOLD until the gates below are satisfied and the concrete deployment is approved.**

## Current release evidence

- The user reports green GitHub Actions and a merged PR. Local HEAD during preparation is `d903a99`. Confirm the merged main SHA and passing run refer to the intended release before deployment. `.github/workflows/test.yml` verifies code but does not deploy it.
- P3-21 verifies all 15 migration files installed on disposable staging, including hosted Giving error responses and preserved business/audit data. It does not establish production schema parity.
- Historical production evidence in `REVISION_II_DEPLOYMENT.md` records migrations through 007. Current production state has not been inspected in this preparation. Never assume that every later migration is pending or replay an applied migration.
- Hosting provider: **Vercel**, selected by the user. [Hosting setup](VERCEL_HOSTING.md) and root `vercel.json` are prepared locally. The project and final public origin remain pending. A provider-issued HTTPS URL may serve as the initial origin if approved. No canonical URL or sitemap should contain a guessed domain.

## Release gates

| Gate | Required evidence | Status |
| --- | --- | --- |
| Source | Merged main SHA, passing Actions URL/SHA, immutable release artifact and previous compatible artifact | Green/merge user-reported; exact release identifiers pending |
| Hosting | Named provider, project owner, approved HTTPS origin, SPA route handling and private-route indexing/cache policy | Vercel selected; local configuration prepared; hosted verification pending |
| Production inventory | Independently confirmed target, current migration history and installed definitions, protected/business/audit baseline, current function version/configuration | Pending; no production connection made |
| Recovery | Private verified database backup, Auth/Storage coverage or explicit separate recovery procedures, custodian, retention, recovery targets and successful isolated restore evidence | Pending |
| Hosted acceptance | Scoped fictional backup/merge/rollback and report/export checks, representative workload limits, documented results | Pending beyond the P3-14/P3-21 evidence |
| Operations | Named operator, recovery/support owner, monitoring and alert destination, approved content/privacy and restore/erase authority | Pending |
| Release approval | Reviewed target, exact pending SQL/function/frontend changes, verification and rollback steps | Pending |

Application JSON export is not complete disaster recovery: it excludes Auth/profiles/audit contents. Keep backup files outside Git, reports and chat. Rehearse destructive recovery only in a separately approved disposable dataset. Preserve the existing staging walkthrough and audit fixtures.

## Hosting configuration to prepare

Use the repository root, Node 24, `npm ci`, `npm run build` and output directory `dist`. Configure SPA fallback to `index.html` for application routes while preserving real assets and applicable hosting exclusions. Verify direct navigation and refresh on `/admin/login`, `/admin/setup` and private routes.

The frontend requires only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from `.env.example`. These are build-time browser settings. Never place service-role, SMTP or server secrets in frontend variables. Keep preview builds mapped to staging, not production. Changing a build variable requires rebuilding the artifact.

Confirm Supabase Site URL and allowed redirect URLs against the approved origin. The User Management runtime independently requires `USER_MANAGEMENT_ORIGIN` and `USER_MANAGEMENT_INVITE_REDIRECT`, with the latter at the same origin's `/admin/setup` path (`supabase/functions/user-management/index.ts`). Verify all other required runtime settings privately. Browser routing, Auth redirects and function CORS must agree. Stage-specific localhost URLs, keys, operator fixtures and invitation recipients must not be copied into production.

Verify production SMTP/sender, limits and branded invitation/reset templates privately. Configure private-route response indexing and cache behavior at the selected host and verify headers. Client metadata is a hint, not access control. Public church facts and contact details require owner confirmation.

## Rollout order after approval

1. Pin the merged release SHA and artifacts. Confirm the intended production project independently. Capture authorized read-only inventory and preservation baselines. Stop on drift or uncertain identity.
2. Verify backup custody and successful isolated recovery. Name the release operator and rollback decision owner.
3. Produce a target-specific migration dry run and review every pending file, privileged grant, compatibility requirement and expected data change. Compare installed definitions for previously applied files. Do not use a blanket staging copy, reset, seed or migration-history repair.
4. Apply only separately approved pending migrations. Verify schema, grants, RLS, audit integrity and protected data against the baseline. Stop on unexpected changes without automatically retrying.
5. Deploy the matching reviewed User Management function/configuration if required by the inspected target. Verify operator provisioning through the approved mechanism. Never promote a staging fixture identity or modify existing approvals implicitly.
6. Deploy the matching frontend only after backend compatibility is verified. Perform anonymous denial checks and user-driven sign-in/read-only smoke checks for Dashboard, Members, Attendance, Giving, Reports and Users. Do not create sample production business records or execute restore/erase as a smoke test.
7. Use a separately approved controlled mailbox for any required production invitation/reset acceptance. The user enters passwords privately. Record sanitized results, deployed SHA, migration versions, function version and monitoring owner before release sign-off.

## Failure and rollback

Pause rollout on unexpected access, data/audit differences, incompatible RPCs or unresolved write outcomes. Preserve logs, audit history and backups. A timeout does not establish rollback: inspect the resulting state before any retry.

Restore the prior frontend artifact only after confirming compatibility with the installed schema and function. Prefer reviewed forward SQL corrections for database defects. Do not blindly drop columns, reverse migrations, delete audit history or overwrite current data from an old backup. Full recovery requires an approved incident decision, isolation from writes, the verified recovery procedure and reconciliation of changes since the backup.

## Immediate next step

Create/configure the Vercel project when its initial deployment target is agreed, and record the initial HTTPS origin. Follow [the hosting setup](VERCEL_HOSTING.md). In parallel, scope an isolated recovery rehearsal with a named owner. Provider selection and a green build do not authorize production deployment.
