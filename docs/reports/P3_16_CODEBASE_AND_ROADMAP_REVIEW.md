# P3-16 — Codebase assessment and prioritized roadmap

November 19, 2026 (Asia/Manila). Reviewed local commit `0ba93ea543ac81eadba4e2623c4781de6dea70c2` on `dev`.

## Executive decision

The core church administration application is implemented. The next milestone is a reviewed release candidate, not another round of broad feature additions. Production remains **HOLD** until exact-version CI, remaining hosted acceptance and operational readiness are resolved.

The existing summary was preserved. This assessment inspected actual routes, feature implementations, adapters, migrations, tests and CI. It ran fresh local checks but did not connect to Supabase, send mail, change accounts, apply migrations, deploy, inspect secrets or modify application code. Historical staging results are labeled separately from today's source verification.

## Implemented features

“Implemented” means there is an active code path and persistence/behavior behind it. It does not imply every path has production or hosted acceptance.

| Feature | What exists | Source evidence | Remaining boundary |
| --- | --- | --- | --- |
| Public website | Branded hero, mission/vision, core values, worship information, visit section, footer and responsive navigation. | `src/pages/Home.tsx`; `src/components/sections/`; `src/content/publicContent.ts:1–15`. | Content is source-managed, not editable through the administrator workspace. Owner confirmation of published facts is still required. |
| Login, setup and recovery | Password login, verified-session checks, setup visibility controls, twelve-character rule, failed-callback guard, reset flow and sign-out. | `src/features/auth/AdminGuard.tsx`; `src/features/auth/AdminSetupPage.tsx`; `src/services/apiAuth.ts:66–95`. | No claim of global provider-session revocation. Recovery branding/callback evidence remains narrower than functional recovery evidence. |
| Dashboard | Connected aggregates, membership totals, recent members, attendance/Giving trends and visitor registration metric. | `src/pages/Dashboard.tsx:2`; `src/features/dashboard/ChurchDashboard.tsx`; `src/services/apiAnalytics.ts`. | Broader hosted analytical reconciliation is not established by the four-record walkthrough. |
| Members | Persisted add/view/edit/delete, filtering, groups, statuses, optional contact/address, revision checks and audit records. | `src/pages/Members.tsx`; `src/features/members/MembersPage.tsx`; `src/services/apiMembers.ts`. | No bulk import interface. Real-data collection and retention decisions remain operational requirements. |
| Groups | Five fixed primary categories, counts, member previews and links into filtered Members. | `src/features/groups/GroupsPage.tsx`. | Read-only grouping is intentional. Separate group CRUD, leaders and fellowship administration are not implemented. |
| Attendance | Service creation, member roster, filters and persistent present/not-present checkboxes. | `src/pages/AdminAttendance.tsx:2`; `src/features/attendance/AttendancePage.tsx`; `src/services/apiAttendance.ts`. | No production correction-history editor. Demonstration correction components do not establish a live feature. |
| Giving | Date, giver, type, payment method, amount, filtering, totals, revision-aware edit/delete and audit. | `src/pages/Giving.tsx:2`; `src/features/giving/GivingForm.tsx:32–61`; `src/services/apiGiving.ts:71–91`. | New UI receipts are date-based. No service selector, payment collection or full accounting. Conflict errors are generic. |
| Reports and exports | Monthly analytics, charts, membership/attendance/Giving breakdowns and CSV/PDF exports. | `src/pages/Reports.tsx:2`; `src/features/reports/ChurchReportsPage.tsx`; `src/services/apiExports.ts`; `src/utils/exports.ts`. | Browser file contents and hosted aggregate accuracy need a broader release acceptance sample. |
| Church settings and data tools | Revision-aware church profile, JSON backup, validation, restore preview, merge restore and typed erase confirmation. | `src/features/settings/SettingsPage.tsx:145–351`; `src/services/apiSettings.ts:39–71`; `supabase/migrations/20261111000600_backup_restore.sql`. | Implemented, but hosted restore/erase rehearsal and recovery sign-off remain open. An application export is not a replacement for a verified database recovery strategy. |
| User Management | Operator-only invite/resend/reissue/renew/cancel/activate/deactivate, read-only list for ordinary administrators, reasons, revisions, rate limits, idempotency and reconciliation. | `src/features/users/UsersPage.tsx`; `supabase/functions/user-management/handler.ts`; migrations 009–012. | No administrator audit browser or manual reconciliation UI. Current recovery tooling is operator/runbook-based. |
| Testing and CI | Vitest, disposable PGlite databases, isolated Playwright, runtime typecheck, audit gate and failure artifacts. | `src/test/database/`; `playwright.config.ts`; `e2e/fixtures.ts`; `.github/workflows/test.yml`. | Local success does not establish the latest hosted CI result or production behavior. |

Actual route boundaries use `ChurchDashboard`, `ChurchReportsPage`, connected Members, `AttendancePage`, `GivingPage` and `SettingsPage`. Remaining demo files should not be mistaken for active production routes. The route tree is in `src/App.tsx:78–98`.

## Gaps, impact and priority

These priorities are delivery decisions, not newly discovered security severity ratings.

### P0 — Release gates

1. **Exact-commit PR/CI and deployment compatibility are not verified here.** The workflow exists and local checks are being recorded below, but there is no inspected latest-run URL/SHA in this review. Without it, a PM cannot establish what will actually merge or whether the deployed schema matches that version. Review `.github/workflows/test.yml`, the current commit and the production/staging migration difference before release. Do not rerun the old P3-12 file selection as the current handoff.
2. **Hosted backup/restore recovery acceptance remains open.** Settings exposes real restore and erase functions, not placeholders. Local database coverage is useful, but the two-admin exercise did not prove hosted recovery, conflicts, rollback or realistic payload limits. A scoped disposable rehearsal, backup retention policy, recovery owner and restore timing target are required. Do not execute destructive drills implicitly. See `docs/setup/REVISION_II_STAGING_VERIFICATION.md:140–150`.
3. **Operational release ownership is incomplete.** This repository provides a test workflow and historical deployment instructions, not evidence of an approved current rollout, monitoring/alerting, recovery ownership or rollback rehearsal. The practical risk is an incident with no agreed response or tested recovery. Platform capabilities must be verified separately; their absence from source does not prove they are disabled remotely.

### P1 — Acceptance and correctness clarity

4. **Giving collapses distinct failures into a generic message.** `src/services/apiGiving.ts:10–15` and `:71–91` erase the distinction between a stale revision, access denial and a transport failure. SQL does enforce the revision in `supabase/migrations/20261111000500_reporting_settings.sql:6–18`. During staging the old form did not overwrite PHP 125, but the generic browser response could not identify the exact failure. Improve this using fixed safe error categories, retained drafts and no automatic mutation retry. Do not expose raw provider/database messages or infer failure categories from broad string matching.
5. **The walkthrough fixture does not match the live Giving form.** `GivingForm.tsx:38` deliberately clears service association for new/date-changed receipts. `scripts/verify-business-fixture-local.mjs` supplies a linked service directly to SQL. Neither is proof of the other's UI scenario. Preserve the historical result and align a new acceptance fixture with date-based behavior. Add service selection only if the owner wants that product feature. This is primarily a test/requirements mismatch, not proof of corrupt data.
6. **Hosted acceptance is narrower than the feature surface.** Shared member/attendance/Giving edits, account controls and inactive denial were verified historically. That does not cover all dashboard/report aggregates, filtered export contents, settings conflicts, limits or restore/erase. Expand acceptance with a small hand-derived fictional dataset and explicit expected totals. Do not relabel mocked browser cases as hosted tests.
7. **Public content has no administration workflow.** Schedule/navigation content is hardcoded in `src/content/publicContent.ts`; the public sections do not read the private church profile as a publishing system. Updates currently require source changes. If staff need independent editing, this becomes a separate CMS feature with approval, validation and public-read rules. Otherwise source-managed content can remain the initial release policy.
8. **Some documentation still describes obsolete prototypes or policy.** Later reports supersede old claims that routes are previews, integrations are absent or MFA is mandatory. Misreading them can cause incorrect setup and release decisions. Consolidate the current feature/status statements while retaining historical execution records. `docs/PROJECT_SUMMARY.md` is an existing uncommitted summary, not a replacement for reconciling every specification.

### P2 — Optional improvements after the release gates

9. **No in-app audit review/export workflow.** Audit records exist, but no audit route is exposed in `src/App.tsx`. A narrowly authorized, paginated audit viewer could improve investigation. It needs a privacy/visibility policy before implementation.
10. **No bulk member import or broader group administration.** Add only if real administrator workflows justify them. Imports would require preview, validation, duplicate handling and auditable writes.
11. **No new scale benchmark or full accessibility certification.** Responsive tests are present, but this review does not establish realistic large-data performance, exhaustive keyboard/screen-reader behavior or cross-browser acceptance. Use the expected church dataset and actual target devices rather than inventing enterprise-scale requirements.

## Deliberately excluded, not broken or forgotten

- Public visitor/member self-check-in and public registration are excluded from the current release.
- Mandatory MFA was explicitly removed from the login policy. Restoring it would be a new product/security decision.
- Ordinary active administrators intentionally share business access. Treasurer/Pastor/Secretary roles are not approved or implemented.
- Payments, payroll, full accounting, native mobile apps and multiple-church tenancy are outside the current app scope.
- Group management is not a promised separate organization hierarchy.

## Historical staging evidence

The last recorded staging state in P3-14/P3-15 has fourteen migrations, User Management function version 3 with JWT verification, inactive test accounts A/B and four retained fictional business records. Both users confirmed post-deactivation Access denied and final sign-out. PHP 125, present attendance and B's audited edits were preserved.

These are November 17 execution records, not a fresh November 19 Supabase inspection. This review deliberately made no remote environment connection. The 08:00 service was confirmed user input rather than the planned 08:14. Recovery branding/callback and the exact hosted stale-error response retain the previously documented limits.

## Fresh local verification

Results below apply to the reviewed source on November 19. They do not certify hosted CI or deployment.

| Check | Result |
| --- | --- |
| Full unit/component/database suite | 417 passed across 70 files. |
| Full isolated browser suite | 36 passed. |
| Application/E2E typecheck | Passed. |
| Trusted Edge runtime typecheck | Passed. |
| Production build | Passed. |
| Read-only npm advisory audit | Zero known vulnerabilities across all severities. No packages changed. |

The browser suite runs one worker, no retries, fresh fictional fixtures and a dedicated local server. All external HTTP is blocked except its permitted application/mock boundary. Build and audit results do not imply that old real environments have been upgraded. No clean reinstall, live CI lookup or new remote deployment occurred in this review.

## Execution roadmap

| Order | Task | Definition of done |
| --- | --- | --- |
| 1 — P3-17 | Exact-source release-candidate review and CI handoff | Review `0ba93ea` and any subsequent changes, include reviewed documentation, inspect branch/PR target and obtain the actual green run URL/SHA. User controls commit/push/PR/merge. Freeze feature scope for the candidate. |
| 2 — P3-18 | Giving conflict clarity and aligned acceptance | Safe actionable conflict behavior, no raw errors or blind retry, fixture matches date-based UI, deterministic stale-write assertions and recorded hosted evidence where authorized. Reverify CI if code changes. |
| 3 — P3-19 | Broader staging acceptance and recovery rehearsal | Approved fictional dataset, hand-derived report/export totals, settings revision checks and a separately scoped backup/restore drill with preserved evidence and a recovery owner. No production or unapproved erase. |
| 4 — Release review | Operational and content sign-off | Approved church facts, privacy/retention, monitoring and support owners, verified backup recovery, schema/frontend rollout and rollback plan, explicit release decision. |
| 5 — Post-release scope | CMS, audit viewer, imports or broader roles | Pick one demonstrated need at a time, approve its policy and acceptance criteria, then implement. These are not automatic release requirements. |

**Immediate action:** finish recording this exact-source assessment, then review the candidate/CI handoff. Do not add roles, service-linked Giving, a CMS or new administrative modules merely because they are absent. The highest-value work now is making the implemented app verifiable and operable as a release.
