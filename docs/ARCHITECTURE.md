# Frontend architecture

Specs [002](specifications/improvements/002-attendance-loading.spec.md) and [003](specifications/improvements/003-report-query-performance.spec.md) add locally verified read RPCs for bounded service rosters and aggregated, paginated reports. The frontend requires migrations 014/015 before deployment. Rosters return 20 members with whole-service totals; report pages return database weekly sums and ten ranked members. Confirmed attendance writes invalidate roster queries. Hosted deployment/acceptance remains separate.

Current source, November 22: Dashboard and Reports routes use `ChurchDashboard` and `ChurchReportsPage` with the protected analytics services. All production features use connected repositories. Superseded demo and membership overview screens have been removed. Member test fixtures live under `src/test/fixtures/` and are explicitly injected; production auth and logout clear private caches without importing demo stores. Shared repository query identity lives in `src/utils/loaderKey.ts`. Earlier dated delivery notes below are historical.

November 16 email acceptance: [P3-10](reports/P3_10_STAGING_EMAIL_ACCEPTANCE.md) passes controlled live invite/resend, cooldown, recorded idempotent results and cancellation with an inactive account. The user confirmed both Gmail messages and correct branding. Recovery-email delivery and successful hosted reissue of the prior recipient remain untested. PM staging sign-off and hosted CI are still open. Production HOLD.

Current reissue update: [P3-08](reports/P3_08_REISSUE_IMPLEMENTATION.md) implements audited failed-invitation reissue and applies migration 011 plus function version 2 to disposable staging only. Brevo host/rate settings are verified and credentials are user-reported corrected. The approved [P3-09 recovery](reports/P3_09_SCOPED_SMTP_RECOVERY.md) is applied: the failed SMTP attempt is reconciled with audit history preserved. Successful live delivery/resend remains open. Earlier counts/deployment notes below are historical. Production HOLD.

## Approved User Management policy and local implementation — November 15, 2026

Only a privately designated, currently active System Operator may invite/resend/cancel or activate/deactivate administrators. Other active administrators may view a narrow paged account list; list email visibility is not approved, so no email is returned. All activated accounts remain trusted administrators with existing permissions; no Treasurer/Leader/Pastor/Secretary roles or MFA changes are introduced. The local `/admin/users` feature, service-only Edge boundary and forward migration `20261115000900_user_management.sql` implement this policy locally. Provider request success, invitation acceptance and explicit activation are separate. Self-deactivation remains blocked pending a separate decision. Deactivation denies subsequent protected database requests but does not revoke provider sessions; cancellation blocks application acceptance/activation, not already emailed provider links. Historical proposals and priority-only notices below are superseded for this scope. Nothing is deployed or remotely applied; production remains HOLD. See [implementation, bootstrap, limitations and staging handoff](reports/USER_MANAGEMENT_IMPLEMENTATION.md).

Current scope — November 14, 2026: the public attendance/check-in page and route are removed; unknown `/attendance` URLs use the existing homepage fallback. Private `/admin/attendance` routes, schema and visitor-registration analytics are retained. User Management is now prioritized for architecture/policy approval only; no new roles or account-management endpoints are implemented. See [P1-03](reports/P1_03_CHECKIN_REMOVAL_USER_MANAGEMENT.md).

Current database status: reviewed Revision II migrations 005–007 were applied after explicit user authorization, and public schema types were regenerated. The local frontend can now use Dashboard/Reports/Settings contracts. No frontend deployment or hosted restore/erase was performed; see the [execution record](setup/REVISION_II_DEPLOYMENT.md). Older pending-schema notes below describe the implementation stage.

## Revision II ? pending production deployment

Dashboard, monthly Reports, service roster, CSV/PDF exports, Giving Method, cached access verification and Settings/backup workflows are implemented and verified locally. Migrations 005?007 are **not applied to production**: automatic review requires explicit approval for privileged restore/erase deployment. New frontend contracts require that schema. No hosted records/Auth settings changed. [Project manager delivery report](sprints/revision-ii.md) and [deployment handoff](setup/REVISION_II_DEPLOYMENT.md) supersede older conflicting current-state notes below.

## Current Giving and workspace stage

Giving is connected through apiGiving and feature query/mutation hooks. PostgreSQL RPCs page/filter receipts, compute period summaries and search bounded member/service options. Members and Services lists also use server pages. Workflows needing the complete directory retain existing paged reads. AdminSidebar owns profile/public/logout controls; no fixed AdminHeader remains. Shared Pagination, GroupTag and ConfirmationModal extend existing controls. See [delivery](sprints/giving-records.md); older demo/header descriptions below are historical.

Status: Supabase administrator authentication, Members, service attendance and Giving persistence are connected in the local frontend. Dashboard, Groups and membership Reports read the connected directory. UM-01 is locally implemented with PM-review corrections; isolated staging acceptance remains pending. Historical demonstration notes below do not describe the current implementation.

## Adopted workflow

Use the feature-based workflow familiar from The Wild Oasis, adapted to this project's TypeScript, Tailwind, React Router, and security model. TanStack Query owns asynchronous data, caching, and mutations; React Hook Form owns registered input values and validation; local React state owns UI selection/disclosures; React Hot Toast provides brief operation feedback. Keep persistent/field errors inline. No additional global-state or styling library is needed.

## Structure

```text
src/
  app/AppProviders.tsx       Query provider and shared toast outlet
  pages/                     Route boundaries and public pages
  features/
    auth/                    Access guard, onboarding, useLogin
    members/                 Domain UI/types/validation, query/mutation hooks, demo adapter
    attendance/              Services, registered-member roster and presence mutations
    dashboard/               Derived demo summaries
    giving/                  Demo contribution visualization
    reports/                 Derived demo reports
    settings/                Read-only configuration display
  services/
    supabase.ts              Lazy typed browser client; publishable key only
    apiAuth.ts               Password login, recovery, and local sign-out requests
    apiMembers.ts            Authorized member requests and row mapping
    apiAttendance.ts         Authorized services and explicit presence upserts
    queryClient.ts           Query defaults and private-cache lifecycle
  ui/                        Shared controls, headers, tables, states, notices
  components/                Church identity, public layouts/sections, workspace composition
  layouts/                   Admin shell and navigation
  hooks/                     Shared hooks; prototype query compatibility adapter
  utils/formatters.ts        Currency/date display helpers
  content/                   Approved public content
  mocks/fixtures/            Fictional records, never hosted seed data
  types/                     Generated database types
  test/                      Test providers, cleanup, database tests
```

Pages choose the feature and data mode. Features own workflow components, types, validation and query hooks. Services own network calls; UI components never call Supabase directly. Feature-owned demo repositories remain separate from connected services. Avoid circular feature imports and empty scaffolding directories.

## Data flow

Route page -> feature view -> feature query/mutation hook -> service or demo repository -> Supabase or in-memory fixtures.

Members uses useMembers/useMember and useMemberMutations. Query keys distinguish repository scopes and list/detail records. Confirmed mutations update both caches and mark lists stale for subsequent refresh. There is no optimistic database success and no automatic retry of writes, so ambiguous network failures retain drafts and instruct a reload. UUID/revision checks and database RLS are preserved. Other workspaces use a small Query-backed compatibility adapter until they receive domain-specific integration hooks.

Queries default to 30-second freshness, no automatic retry, and no focus refetch. Guard foreground checks remain independent. Avoid refetching an open form out from under an administrator. Explicit Reload/Retry controls and route remounts fetch current records. No query-cache persistence or localStorage record persistence is enabled. Mutations have zero inactive retention; login additionally resets its mutation and password field after completion.

## Forms and feedback

Member add/edit, login, attendance session creation, and attendance corrections use React Hook Form. Shared TextField and SelectField forward refs to their native controls, preserving labels/descriptions/focus. The member resolver reuses domain validation, and connected services/database constraints validate again. Existing onboarding and claim-review controls remain operational; migrate them when their next feature work needs it rather than silently changing security behavior.

Toasts announce confirmed member/attendance operations. Field errors and actionable request errors remain inline so they are not lost when a toast expires. Toast colors consume the same semantic theme as other controls.

## Authentication and private state

AdminGuard verifies the Auth user and current active profile before rendering the admin subtree. The owner explicitly approved password-only login; mandatory MFA was removed by migration 20261110000200. Account changes, denial, sign-out, and login replacement clear private Query caches and toast state. Cache generations prevent mutations started before clearing from restoring private data or success feedback afterward; cancellation prevents late query results from restoring removed entries. Route unmounts discard form/local view state. Database RLS remains the security boundary.

Do not request passwords, session tokens, or authenticator secrets in chat. No secret/service-role credential belongs in frontend variables. Public pages can render without Supabase configuration because client initialization is lazy.

## Routing and performance

Preserve the existing URLs, including /admin/members/:memberId. Route boundaries lazy-load admin pages, guard/layout, and secondary public forms through Suspense. The public Home remains immediately available. Libraries and Supabase/admin features therefore do not all ship in the initial public route chunk. No bundle-limit suppression is used.

## Development sequence

1. Update the feature specification and acceptance criteria.
2. Write behavior tests for new workflows; use an isolated QueryClient per test.
3. Implement typed service/repository functions; never return fixtures as a fallback for live errors.
4. Add feature hooks with stable keys, safe mutation feedback, and explicit cache behavior.
5. Compose shared UI and registered form controls; keep route files thin.
6. Verify tests, TypeScript, build, and manual browser behavior. Do not claim absent lint/browser checks.
7. Synchronize requirements/security/setup documents when actual behavior changes.

Keep tests next to the service/feature they cover. The test render helper provides QueryClientProvider and Toaster. Test utilities disable retries and use isolated caches to avoid cross-test record leakage.

## Verification and limitations

106 automated tests pass across 36 files, including existing workflows, cache mutation updates, late-response protection, and password recovery. TypeScript/build pass. Browser visual, keyboard, and real-session regression checks remain owner tasks. No database, RLS, hosted Auth configuration, or church content changes are part of these frontend stages. No additional contact fields, charts, date library, or global state manager were introduced.

## Password recovery stage

Login links to two lazy route boundaries: /admin/forgot-password and /admin/reset-password. Both reuse the login layout, shared controls, React Hook Form, and feature-level mutation hooks. Services own reset email requests, verified password updates, and local sign-out. See the [recovery specification](specifications/admin/password-recovery.spec.md) for session behavior and deployment requirements.

## Connected membership overview sprint

Historical: `MemberDashboard` and `MembershipReportsPage` previously shared the Members repository. They were superseded by the church analytics routes and removed during the November 22 cleanup, together with their exclusive helpers and tests. See the retained [sprint record](sprints/membership-overview.md) for the earlier delivery.

## Shared management dialogs

Modal in src/ui owns native dialog/top-layer behavior, focus, scroll locking and pending dismissal protection. Feature forms own React Hook Form values, validation and their existing persistence handlers. Member requests retain revision-aware Supabase integration. Historical attendance session/subject correction and submission-review dialogs were demo-only and have been removed. Connected service creation and member attendance remain. See the historical [modal sprint](sprints/modal-forms.md).

## Workspace refinement

AdminHeader reserves its measured fixed height; WorkspaceContext suppresses redundant route headings within the shell. Member presentation helpers own initials and safe CSV generation; the connected row menu is feature-scoped and portaled to avoid table clipping. Members services map additive contact/address/status fields and call the narrowly authorized revision-aware delete_member RPC. Delete mutations update shared list/detail caches only after server success. See [sprint evidence](sprints/workspace-refinement.md).

## Complete UI system refinement

Shared Panel, StatCard, TableToolbar and optional DataTable pagination are maintained in src/ui. Workspace CSS is scoped in src/styles/admin.css and imported after the baseline styles, retaining the centralized Tailwind palette. Groups is a read-only feature using the authorized Members query and group-filtered directory links; it is not a new fellowship/schema model. No auth, persistence or financial behavior changed. See [UI sprint and visual verification](sprints/ui-system.md).

## Connected service attendance

Production Attendance uses useServices/useServiceAttendance and useAttendanceUpdates with apiAttendance. Queries are scoped by repository and service ID. The roster starts from every registered member and overlays explicit boolean records; missing rows mean absent. Mutations lock the pending member row, cancel stale reads, write confirmed cache results and suppress late responses after private-cache clearing. Service counts refresh after confirmed writes. Backend reads are paginated. Active-administrator RLS protects both tables and a unique service/member constraint prevents duplicates. Native Checkbox is shared in src/ui. Legacy demo correction components remain isolated from production routes. See [specification](specifications/admin/service-attendance.spec.md) and [sprint evidence](sprints/service-attendance.md).
