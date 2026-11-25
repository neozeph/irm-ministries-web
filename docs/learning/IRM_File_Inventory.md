# IRM file inventory

Snapshot: November 23, 2026 (Asia/Manila). Selected source files, not every dependency or generated artifact. All paths are relative to the repository root. Priority 1 = learn first; 2 = follow a feature; 3 = advanced/security/release.

## Startup, routes and presentation

| File | Priority | Important symbol / reason it exists | Communicates with |
| --- | --- | --- | --- |
| `src/main.tsx` | 1 | createRoot mounts providers, router, styles and App | index.html -> AppProviders -> App |
| `src/App.tsx` | 1 | App defines lazy public/protected nested routes | pages, AdminGuard, AdminLayout |
| `src/app/AppProviders.tsx` | 1 | AppProviders shares QueryClient and notifications | main.tsx, queryClient |
| `src/pages/Members.tsx` | 1 | Members maps group URL parameter to props | Router -> MembersPage |
| `src/layouts/AdminLayout.tsx` | 2 | AdminLayout shares shell, drawer/export dock and Outlet | navigation, feature content |
| `src/layouts/admin/navigation.ts` | 2 | Shared navigation definitions | sidebar and drawer |
| `src/pages/Home.tsx` | 2 | Public church interface | publicContent and assets |
| `src/content/publicContent.ts` | 2 | Content separated from public rendering | Home |
| `src/ui/Button.tsx` | 1 | Button/buttonClasses share variants and pending states | feature callers, CSS |
| `src/ui/Modal.tsx` | 2 | Accessible reusable dialog | forms, details, confirmations |
| `tailwind.config.js` | 2 | Color/type/radius theme tokens | CSS and Tailwind build |
| `src/styles.css` | 2 | Tailwind directives and shared/public classes | main.tsx, UI |
| `src/styles/admin.css` | 2 | Administrator layout/design classes | main.tsx, admin features |

## Members: recommended first feature

| File | Priority | Important symbol / reason it exists | Communicates with |
| --- | --- | --- | --- |
| `src/features/members/MembersPage.tsx` | 1 | MembersPage coordinates filters, paging, modals and writes | route wrapper, hooks, repository, UI |
| `src/features/members/components/MemberForm.tsx` | 1 | MemberForm/resolver collect and validate drafts | MemberDraft, validateMember, controls |
| `src/features/members/memberValidation.ts` | 1 | validateMember, normalizeName, manilaToday | form and apiMembers |
| `src/features/members/types.ts` | 1 | Member, Category and memberStatuses contracts | components, hooks, adapter |
| `src/features/members/data/repository.types.ts` | 2 | MemberRepository describes operations | real adapter and test fixtures |
| `src/features/members/useMembers.ts` | 2 | memberKeys/useMembers/useMember name and load caches | directory/detail queries |
| `src/features/members/useMemberMutations.ts` | 2 | Writes, revisions and dependent-cache invalidations | repository -> related caches |
| `src/services/apiMembers.ts` | 1 | supabaseMembersRepository/mapMember translate data | Supabase, types, validators |

## Other features and data adapters

| File | Priority | Reason / important behavior | Communicates with |
| --- | --- | --- | --- |
| `src/features/attendance/AttendancePage.tsx` | 2 | Service list, period and pages | repository, form, UI |
| `src/features/attendance/ServiceAttendancePage.tsx` | 2 | Single-service roster and exports | attendance hook/repository |
| `src/features/attendance/useServices.ts` | 2 | attendanceKeys/useCreateService and guarded refresh | query client, repository |
| `src/features/attendance/useServiceAttendance.ts` | 2 | Roster reads and presence-save lifecycle | attendance adapter/cache |
| `src/features/attendance/serviceTypes.ts` | 2 | Attendance contracts, drafts and validation | forms/hooks/adapter |
| `src/services/apiAttendance.ts` | 2 | supabaseAttendanceRepository maps rows and RPCs | attendance UI -> SQL |
| `src/features/giving/GivingPage.tsx` | 2 | Receipts, filters, form and exports | hooks/repository/UI |
| `src/features/giving/GivingForm.tsx` | 2 | Giving inputs and draft submission | GivingPage, options, validation |
| `src/features/giving/types.ts` | 2 | GivingDraft/GivingRecord/GivingSaveError | form, hook, adapter |
| `src/features/giving/useGiving.ts` | 2 | useGiving/useGivingMutations and invalidations | repository/query client |
| `src/services/apiGiving.ts` | 2 | Receipt adapter and stable save-error mapping | Giving SQL contracts |
| `src/features/groups/GroupsPage.tsx` | 2 | Five groups and bounded member samples | apiGroups, member links |
| `src/services/apiGroups.ts` | 2 | loadGroupSummary validates summary shape | member_group_summary RPC |
| `src/features/dashboard/ChurchDashboard.tsx` | 2 | Dashboard figures/trends | analytics adapter, UI |
| `src/features/reports/ChurchReportsPage.tsx` | 2 | Period/ranking pages and exports | analytics adapter/types |
| `src/features/reports/analyticsTypes.ts` | 2 | Dashboard/report/profile contracts | dashboard, Reports, adapters |
| `src/services/apiAnalytics.ts` | 2 | analyticsRepository reads summary RPCs | dashboard and Reports |
| `src/features/settings/SettingsPage.tsx` | 3 | Profile and guarded recovery interface | apiSettings, validation |
| `src/features/settings/backupValidation.ts` | 3 | Validates supported backup structure | Settings, apiSettings |
| `src/services/apiSettings.ts` | 3 | settingsRepository: profile/backup/restore/erase | backup types and SQL |
| `src/services/apiExports.ts` | 2 | Complete authorized paging/cancellation | export handlers |
| `src/utils/exports.ts` | 2 | CSV/PDF construction/download helpers | export callers |

## Identity and security boundaries

| File | Priority | Reason / important symbol | Communicates with |
| --- | --- | --- | --- |
| `src/features/auth/AdminGuard.tsx` | 2 | Identity and active approval before private routes | Auth, get_admin_access, cache |
| `src/services/supabase.ts` | 2 | getSupabase creates typed browser client | public VITE_ config |
| `src/services/adminAccess.ts` | 3 | requireAdminAccess/forgetAccessCheck | adapters and queryClient |
| `src/services/queryClient.ts` | 2 | createQueryClient, clearPrivateCache, privateCacheEpoch | providers/guard/write callbacks |
| `src/services/localLogout.ts` | 3 | Local logout-lock state | guard and auth flows |
| `src/features/users/UsersPage.tsx` | 3 | Account interface/operator-only controls | useUsers, apiUsers |
| `src/features/users/useUsers.ts` | 3 | Account query/mutation lifecycle | UsersPage/repository |
| `src/services/apiUsers.ts` | 3 | usersRepository; narrow fields and Edge calls | management RPCs/function |
| `supabase/functions/user-management/index.ts` | 3 | Trusted runtime, origin/config checks and provider calls | handler, SQL, Auth |
| `supabase/functions/user-management/handler.ts` | 3 | parseCommand/createHandler authorization flow | runtime dependencies |
| `src/types/database.generated.ts` | 3 | Staging-derived public schema types, not migrations | typed Supabase adapters |

## Tests, build and delivery

| File | Priority | Why it exists / relationships |
| --- | --- | --- |
| `package.json` | 1 | npm commands, dependencies and Node 24 engine |
| `package-lock.json` | 3 | Exact resolution used by npm ci |
| `vite.config.ts` | 2 | React plugin and Vite build/server |
| `vitest.config.ts` | 2 | src test discovery, jsdom and shared setup |
| `src/test/setup.ts` | 2 | Vitest environment setup |
| `src/features/members/memberValidation.test.ts` | 1 | Validator outcomes |
| `src/features/members/MemberWorkflow.test.tsx` | 2 | Rendered member workflow checks |
| `src/test/database/readPerformance.test.ts` | 3 | Real migrations and paged-summary SQL in PGlite |
| `src/test/server/userManagementRuntime.test.ts` | 3 | Trusted entry wiring with boundary mocks |
| `playwright.config.ts` | 2 | Loopback-only local browser suite |
| `e2e/business-fixture.ts` | 3 | Fictional HTTP/Auth with fresh real local SQL |
| `e2e/core-workflows.spec.ts` | 2 | Core CRUD/revision/total/export outcomes |
| `e2e/giving-conflicts.spec.ts` | 2 | Stale/denied/uncertain Giving responses |
| `playwright.staging.config.ts` | 3 | Separate real-staging anonymous runner |
| `staging-e2e/anonymous.spec.ts` | 3 | Actual staging anonymous route/API boundaries |
| `.github/workflows/test.yml` | 2 | Node 24 install/audit/tests/typechecks/build/E2E |
| `vercel.json` | 2 | Vite output/admin rewrites/private noindex headers |
| `.env.example` | 1 | Public browser variable names and placeholders |
| `.gitignore` | 2 | Excludes credentials/env/build/test/staging artifacts |
| `docs/AGENTS.md` | 1 | Scope, communication and spec rules |
| `docs/feature-workflow.md` | 2 | Change loop, tests, review and login boundary |
| `docs/testing/e2e.md` | 2 | Authoritative browser-test setup and limits |
| `docs/specifications/improvements/README.md` | 2 | Numbered specs and local/hosted status |
| `docs/specifications/improvements/015-release-handoff.spec.md` | 3 | Migration hashes, release order and open gates |
| `docs/specifications/improvements/015-acceptance-results.md` | 3 | Dated observed staging results, not live certification |

## Actual migration sequence

Files below are in execution order. Read subsequent ALTER statements as well as initial table definitions. Applied shared migrations are immutable. Local filenames do not prove a hosted target's history.

| File in `supabase/migrations/` | Purpose |
| --- | --- |
| 20261110000100_member_foundation.sql | Profiles/categories/members/audit and initial RLS |
| 20261110000200_password_only_admin.sql | Password-only approved-admin policy |
| 20261111000100_member_management.sql | Member fields/statuses/revision-aware deletion |
| 20261111000200_service_attendance.sql | Services and attendance |
| 20261111000300_giving_records.sql | Giving records and operations |
| 20261111000400_admin_listing_pages.sql | Existing server listing pages |
| 20261111000500_reporting_settings.sql | Reports/settings/Giving methods |
| 20261111000600_backup_restore.sql | Validated backup/merge/erase |
| 20261111000700_filtered_exports.sql | Filtered export contracts |
| 20261112000800_dashboard_refinements.sql | Dashboard refinements |
| 20261115000900_user_management.sql | Account management and private ledgers |
| 20261115001000_preserve_invitation_acceptance.sql | Acceptance-race preservation |
| 20261115001100_failed_invitation_reissue.sql | Audited failed-invitation reissue |
| 20261117001200_expired_invitation_renewal.sql | Expired invitation renewal |
| 20261119001300_giving_save_error_codes.sql | Stable Giving error codes |
| 20261122001400_attendance_roster_page.sql | Bounded roster, Spec 002 |
| 20261122001500_report_page.sql | Report/ranking page, Spec 003 |
| 20261122001600_service_period_page.sql | Bounded period service page, Spec 006 |
| 20261122001700_dashboard_visitor_summary.sql | Dashboard visitor summary, Spec 007 |
| 20261122001800_member_group_summary.sql | Bounded group summaries, Spec 008 |

## Feature/evidence boundary

Implemented: directory/groups, service attendance, Giving records, summaries/reports, recovery UI and operator-managed accounts. The route tree does not establish a payment gateway or general member self-service portal.

Recorded staging evidence: migrations through 018, generated types, 41 actual API assertions and a separately activated ordinary staging admin. Full browser/large-data/recovery acceptance remains incomplete. Production schema parity, Vercel frontend release and hosted CI execution remain pending in the evidence. This inventory proposes no new features.

Public tables: members, member_categories, services, service_attendance, giving_records, profiles, church_settings, audit_logs. Private tables: system_operator, admin_invitations, admin_operations. Supabase owns auth.users. Generated types do not grant permissions.

Only the three requested learning documents were created. No application code or hosted settings were changed for this guide.
