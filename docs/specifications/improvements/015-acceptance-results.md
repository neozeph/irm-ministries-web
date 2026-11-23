# Spec 015: Hosted acceptance results

November 22, 2026 (Asia/Manila). **Partial hosted acceptance passed. Migrations 014–018 are applied to staging; 41 real API assertions passed. Authenticated browser and larger-data/mutation acceptance remain pending.**

## Initial checks before authorized application

At initial preflight, Supabase project metadata confirmed irm-ministries-staging, reference afzxkbamwjmrvnhgfozs, region ap-northeast-2, ACTIVE_HEALTHY. The other project was not queried. All database commands explicitly targeted staging; no local project link was changed.

- npm.cmd run test:staging:browser: 3 passed in 6.6 seconds. Actual staging anonymous/private-route protection, unavailable setup without invitation, anonymous list RPC and Edge denial passed. No stored authenticated browser session or credentials used.
- Remote migration history: 15 applied files through 20261119001300. At that time, all five additions 20261122001400 through 20261122001800 and the new roster, report-page and group-summary RPC signatures were absent.
- Read-only catalog check: all eight public application tables have row-level security enabled.
- Aggregate preservation baseline: 1 member, 1 service, 1 attendance row, 1 Giving record, 9 profiles and 73 audit records. No identities or record contents were printed.
- Target-pinned db push --skip-vault --dry-run lists exactly the five files in the Spec 015 manifest. It listed no seeds or roles. That dry run applied nothing; the later approved application is recorded below.

## Business-data fingerprints before any migration

These hashes compare preservation without exposing record contents. They are not backups.

| Table | Fingerprint |
| --- | --- |
| members | ff2526984d68c8c7aca66b92cd9ab240 |
| services | db11e2ff2cb5465a4b4fb89182180170 |
| service_attendance | 65a4c70e9b529fc75a551671d9ca2460 |
| giving_records | 01b2e8396455cd68bd58fe425fad8f98 |

## Prerequisites recorded before application

Applying the five reviewed migrations to this staging target was a distinct schema change. The reviewed concrete candidate is the manifest in [Spec 015](015-release-handoff.spec.md). Before application, confirm authorization, unchanged hashes/history, and a recoverable backup/recovery owner. Backup availability had not yet been verified at that preflight. The follow-up below records the actual backup inspection and scoped recovery alternative.

At initial preflight, authenticated gateway, large-directory pagination/exports, exact report totals, cache mutations, revocation and authenticated phone/desktop smoke acceptance were unexecuted. The follow-up below supersedes that initial gateway status. The three anonymous checks do not certify those paths. Existing local 452-test/90-browser evidence remains separate. No account creation, invitation, email, record edits, production access, deployment or destructive recovery action occurred during that initial preflight.

The CLI initializes its managed login role during remote migration inspection, as in the established staging procedure. This is not an application schema migration. Initial sandbox CLI help failed on its telemetry-file write; the read-only remote commands subsequently ran under approved escalation.

## Authorized migration and API follow-up

The user approved applying the five reviewed migrations to staging and continuing acceptance. All five applied successfully to afzxkbamwjmrvnhgfozs only, with no seeds or roles. History now contains 20 migrations through 018. Postflight verified the five RPC signatures, security-definer flags, empty search paths, authenticated execution and anonymous denial. Business fingerprints and all baseline counts, including 73 application audit records, stayed identical.

The provider listed no physical backups and PITR was disabled. A schema dump could not run because the local Docker daemon was unavailable. Instead, before applying these read-function-only migrations, an ignored scoped recovery snapshot saved the existing church_dashboard definition and ACL, plus preservation counts/fingerprints. This is sufficient evidence of the replaced read-function definition, not a full database backup or a tested database restore. No automatic schema reversal or restore is authorized. Full database recovery readiness remains an open release gate.

Actual gateway checks used only existing owned synthetic operator/inactive/unapproved identities from the prior staging fixture manifest. Ownership metadata was verified. Machine-generated magic-link sessions stayed in memory and were signed out locally in finally; no emails, new identities, browser credentials or account permission changes were used. Provider Auth token/session timestamps can change during these checks; no claim is made that Auth internals stayed byte-identical. Application business and audit records were preserved.

All 41 assertions passed: schema/history/preservation, anonymous/inactive/unapproved denial for all five RPCs, approved-administrator success, one-member roster completeness, presence reconciliation, one-service period totals, five minimal group summaries, dashboard visitor/six-month contract, new-versus-retained report totals, no-match search, empty-period page clamping, oversized-page rejection, and final data preservation. This report comparison is compatibility evidence, not an independent hand-calculated large-data financial audit.

| Actual RPC observation | JSON bytes | Elapsed milliseconds |
| --- | ---: | ---: |
| list_service_roster | 492 | 296 |
| church_report_page | 1070 | 267 |
| list_service_period_page | 211 | 149 |
| church_dashboard | 827 | 148 |
| member_group_summary | 393 | 148 |

These are single observations on a one-member/one-service fixture, not performance benchmarks or proof of bounds at larger scale.

Public-schema types were generated from the migrated staging project, reviewed against local declarations, and adopted in src/types/database.generated.ts. Differences were the expected paged/group contracts and previously deployed management RPC declarations. A separate TypeScript staging-RPC argument/return contract passed. Full local regressions after adoption passed: 452 tests across 61 files (284.47 seconds), all 90 local browser scenarios (4.2 minutes), both typechecks and production build (23.85-second Vite stage). This certifies staging parity only, not the production schema.

A staging-only frontend is running at http://localhost:5173 for user-operated login. Authenticated browser acceptance is awaiting user sign-in, as required by docs/feature-workflow.md. No real browser credentials were read or entered. Full hosted acceptance remains open for large-directory pagination/export, hand-calculated period boundaries, cache updates after mutations, active-session revocation, and authenticated phone/desktop/logout behavior.

## User-operated browser account setup

The user reported having no approved staging access. The supplied mailbox matched an existing confirmed but inactive/cancelled staging fixture, so no duplicate invitation or history repair was attempted. The user then explicitly authorized a fresh Gmail alias in the same inbox for a separate staging test identity. Exactly one audited invitation was submitted through the deployed user-management Edge Function, returning HTTP 200 with succeeded outcome. Postflight showed provider_accepted, unconfirmed, inactive and unexpired. Provider acceptance is not proof of inbox delivery or password completion. No resend was attempted.

User-operated password setup is pending. The user has authorized staging activation after successful setup; it must remain guarded by actual accepted invitation state and confirmed identity. No operator designation is planned. The local staging server and handoff tab remain open. The invitation workflow legitimately changes Auth/profile/invitation/operation/audit records, so the earlier 73-audit preservation baseline applies to the migration/read-only API phase only, not to this later authorized provisioning. Business member/service/attendance/Giving records were not changed by account provisioning.

Independent read-only review confirmed the generated types and all 41 results. Its minor documentation finding was corrected by marking initial preflight status historical. Credentials, tokens, recipient addresses and ignored recovery artifacts are excluded from this tracked report.

## Accepted setup and staging activation

The user confirmed password setup. Read-only status verified accepted invitation, confirmed identity and inactive profile before activation. The already-authorized audited activate command returned HTTP 200/succeeded. Postflight verified accepted, confirmed and active for this staging test account. No operator designation or production access was granted. The open browser still showed denial after Retry and reload; it was signed out to allow a fresh user-operated login with the newly activated alias. Browser identity was not extracted from session storage or credentials. Authenticated UI acceptance remains pending fresh sign-in.
