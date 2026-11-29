# Functional requirements

## Current approved invitation flow — November 29, 2026

The owner approved removing the second activation step: the System Operator invites, the recipient completes verified invitation/password setup, and first acceptance activates the profile atomically with audit history. Only the active System Operator may invite/deactivate/reactivate administrators. Deactivation preserves history and repeat setup cannot restore revoked access. The migration changes no existing accounts in bulk. Staging migration 024 is applied; matching frontend/email publication and controlled hosted acceptance remain pending. This supersedes the earlier separate-approval workflow below. See [improvement 030](specifications/improvements/030-invitation-activation-toasts.spec.md).


## Current delivery status — November 29, 2026

Connected implementations exist for Members, fixed Groups, service attendance, Giving, Dashboard, Reports/exports, Settings and administrator management. The older placeholder/prototype tables below are historical, not the current feature inventory. Latest administrator refinements use email-only invitations and username-only presentation; staging migrations through 023 and the invitation function are applied. Matching frontend deployment remains pending in the recorded evidence.

The remaining launch requirements are primarily acceptance and operations: verify the intended operator's real sign-in, complete a fresh invitation/setup/activation/sign-in and password recovery on the official staging origin, reconcile hosted member/attendance/giving/report/export workflows, prove backup restoration, confirm current public church information and operational ownership, and verify the exact release commit/CI/deployment and production backend configuration. See [the current launch checklist](setup/LAUNCH_STATUS.md) for owners and completion criteria. Existing implementations and historical staging tests do not establish final production readiness.

Public content editing is still a separate future feature. Public self-check-in, member accounts, online payments/full accounting, multiple-church tenancy and custom staff roles are outside the approved initial release. All active administrators currently have broad access; restricted finance/staff permissions would require a separate approved role model before anyone needing limited access is invited.

## Approved User Management policy and local implementation — November 15, 2026

Only a privately designated, currently active System Operator may invite/resend/cancel or activate/deactivate administrators. Other active administrators may view a narrow paged account list; list email visibility is not approved, so no email is returned. All activated accounts remain trusted administrators with existing permissions; no Treasurer/Leader/Pastor/Secretary roles or MFA changes are introduced. The local `/admin/users` feature, service-only Edge boundary and forward migration `20261115000900_user_management.sql` implement this policy locally. Provider request success, invitation acceptance and explicit activation are separate. Self-deactivation remains blocked pending a separate decision. Deactivation denies subsequent protected database requests but does not revoke provider sessions; cancellation blocks application acceptance/activation, not already emailed provider links. Historical proposals and priority-only notices below are superseded for this scope. Nothing is deployed or remotely applied; production remains HOLD. See [implementation, bootstrap, limitations and staging handoff](reports/USER_MANAGEMENT_IMPLEMENTATION.md).

## Current PM scope — November 14, 2026

Public visitor/member check-in is removed from the current release, with no public attendance submission. Administrator service attendance and visitor-registration analytics are retained. User Management is elevated to the next core feature, pending approved invitation, manager-authority and deactivation rules. Admin/Treasurer/Fellowship Leader/Pastor/Secretary permissions are not implemented; a role model requires explicit approval and backend enforcement. Public content editing remains separate. See [P1-03 roadmap and proposal](reports/P1_03_CHECKIN_REMOVAL_USER_MANAGEMENT.md). Production remains HOLD. Older check-in prototype/planning passages below are historical and do not reinstate public intake.

## Revision II ? pending production deployment

Dashboard, monthly Reports, service roster, CSV/PDF exports, Giving Method, cached access verification and Settings/backup workflows are implemented and verified locally. Migrations 005?007 are **not applied to production**: automatic review requires explicit approval for privileged restore/erase deployment. New frontend contracts require that schema. No hosted records/Auth settings changed. [Project manager delivery report](sprints/revision-ii.md) and [deployment handoff](setup/REVISION_II_DEPLOYMENT.md) supersede older conflicting current-state notes below.

## Workspace and Giving delivery ? November 11, 2026

Implemented sidebar-owned navigation/profile/logout, content headings without fixed header, shared group colors, formatted/validated Philippine mobile contacts, truncated directory addresses and responsive full-address profiles. Giving is a connected editable receipt register with Date/Giver/Type/Amount, Anonymous, optional service-derived date, safe confirmation, server summaries/search/date filtering/pagination and audited administrator-only mutations. Members/Services listings are server-paged; existing aggregates/rosters/export workflows retain complete paged reads. This supersedes older Giving-demo and fixed-header entries below. [Delivery, preservation evidence and manual checks](sprints/giving-records.md).

## Administrator service attendance — November 11, 2026

IMPLEMENTED / VERIFIED by automated tests: Supabase-backed Services creation (Date/Time only), newest-first list, service-specific detail route, all registered member rows, absent defaults, autosaving present checkboxes, group/name filters and safe loading/error/duplicate handling. Applied additive services/service_attendance migration with unique pair constraints and active-administrator RLS. Existing members/accounts/profiles preserved. This supersedes the old production demonstration session/review/correction workflow; no correction or member self-check-in UI is exposed. See [sprint and hosted verification](sprints/service-attendance.md).

## Complete UI system refinement — November 11, 2026

IMPLEMENTED: consistent workspace tokens, fixed/compact header, sidebar/drawer, shared panels/summaries/toolbars/statuses, optional table pagination, phone/address member search and a protected read-only primary Groups overview. Group links prefilter Members; no new group schema/CRUD is introduced. Existing management interactions remain intact, and public layout/identity are preserved. VERIFIED: 91 tests, TypeScript/build and local desktop/mobile fixture renders. No authentication/database changes. See [UI sprint](sprints/ui-system.md).

## Workspace and Members refinement — November 11, 2026

IMPLEMENTED: fixed Anton section header without duplicate workspace titles; Group terminology; optional contact/address; Active/Inactive/Archived/Visitor; group-colored initials, clean member rows, accessible View/Edit/Delete menu with confirmation; freshly authorized actual-data CSV export. Additive hosted migration and generated types preserve existing members/accounts/profiles. Revision-aware deletion remains administrator-only and atomic with audit logging; direct table deletion stays denied. See [sprint evidence and manual checks](sprints/workspace-refinement.md). These owner-approved fields/statuses/export/deletion supersede the earlier narrower membership scope; authentication is unchanged.

## Modal management forms — November 11, 2026

Member add/edit, attendance session creation and subject corrections now use the shared accessible Modal. Member attendance recording/editing adds service/session, session-bound date, present/absent/excused status, duplicate protection and reasoned correction history in the existing fictional demo store. Supabase member integration and authentication are preserved. See [sprint record](sprints/modal-forms.md) and [acceptance specification](specifications/admin/modal-forms.spec.md); hosted attendance remains deferred.

## Connected dashboard and reports — November 11, 2026

IMPLEMENTED: production Dashboard and Reports now read the authorized connected Members directory. Dashboard derives total/active/archived counts, Manila-calendar month additions, category counts and recent member links. Reports filter current membership by category/status/inclusive date added, validate ranges, and show matching records and category totals. Both share query cache updates after member mutations and provide refresh/loading/error/empty states without fixture fallbacks. Attendance/giving remain demonstrations; no financial summaries, historical membership reports, or exports are claimed. Password recovery HTTP 429 and hosted MFA/recovery verification are deferred and were not investigated or changed in this sprint. See [sprint record](sprints/membership-overview.md).

## Password recovery stage — November 11, 2026

IMPLEMENTED / VERIFIED by seven automated workflow tests: reset-email request, neutral account-existence confirmation, session-gated new-password form, password length/confirmation, safe failures, expiry at submit, and local sign-out with independent retry after a successful update. Login includes a recovery link. See the [specification](specifications/admin/password-recovery.spec.md). Hosted redirect allowlisting, email delivery, and real-browser recovery verification remain pending. Connected Members and password-only guarded administrator login supersede the older prototype descriptions below; other management modules remain demonstrations.
## Current owner-approved policy ? November 10, 2026

The owner explicitly requested password-only administrator login after completing invitation setup. Mandatory MFA statements earlier in this document are superseded. Migration 20261110000200 removes the aal2 requirement from the private active-administrator helper; anonymous, missing-profile, inactive-account, profile-write, audit-write, and deletion restrictions remain. Existing authenticator enrollment is retained but is not challenged by the login flow.

The verified owner profile is active. Login now uses Supabase signInWithPassword; AdminGuard verifies the Auth user and current profile before rendering the admin subtree, rechecks on auth events/foreground return, and blocks uncertain access. Sign out is available in the workspace. Invitation setup now completes after setting a password; no authenticator enrollment is required. Member/attendance/giving/report screens still use fictional data, not live database records. Password recovery, hosted end-to-end browser testing, real member repository integration, and release privacy/backup gates remain pending.


Status: **Requirements documented; most management functions planned.**

“Implemented” below means the described interface exists, not that its backend works. “Prototype” means local interaction without saved records. “Planned” means the working feature is absent.

## Public website

| Feature | Required behavior | Current status |
| --- | --- | --- |
| Home | Welcome visitors and offer clear next steps | Implemented interface at `/` |
| About | Present approved church background | Section exists; content pending confirmation |
| Ministries | Explain confirmed ministries and participation | Placeholder section; details pending confirmation |
| Activities | Show approved upcoming activities | Empty-state section; publishing planned |
| Contact | Provide verified contact and social destinations | Footer section; details pending confirmation |
| Public visitor/member check-in | Excluded from current release | Removed; no page, navigation entry or intake API |
| Service schedules | Show confirmed service days and times | Placeholder in visit section |
| Church location | Show verified address and directions | Placeholder in visit section |

About, Ministries, Activities, and Contact are homepage sections, not separate page routes. No church facts should be invented to fill them.

## Administration

**Planned access rule:** only invited, active, authorized administrators may enter the dashboard initially. Current admin routes are unguarded previews and must not be used with real records.

| Feature | Required behavior | Current status |
| --- | --- | --- |
| Dashboard | Summarize authorized membership and attendance data | Layout and period selector exist; no real statistics |
| Member management | Add, search, update, categorize, and archive members | Placeholder at `/admin/members` |
| Attendance management | Create sessions, review submissions, record attendance, and retain corrections | Placeholder at `/admin/attendance` |
| Giving management | Record contributions by fund and preserve correction history | Placeholder at `/admin/giving`; no transactions |
| Reports | Produce membership, attendance, and permitted giving reports | Placeholder at `/admin/reports`; no generated reports |
| Website content management | Maintain approved public content, schedules, and activities | Planned; no editor or dedicated route |
| Admin user management | Invite, activate, and deactivate authorized administrators | Planned navigation label; no working route |
| System settings | Maintain approved church details and application settings | Placeholder at `/admin/settings` |
| Login and recovery | Authenticate invited administrators, restore sessions, reset passwords, and log out | Login prototype at `/admin/login`; remaining flows planned |

Search, add, filter, export, and management controls in placeholder modules are disabled and do not perform database operations. Dashboard unavailable values must not be presented as zero or fabricated totals.

## Member categories

Every member must have **exactly one primary category**:

| Category | Meaning supplied for this project |
| --- | --- |
| Kalalakihan | Male |
| Kababaihan | Female |
| YMO | Young Married Organization |
| YWAP | Youth with a Purpose |
| Kidz | Children |

These are member categories, not separate fellowship groups. Category assignment is planned; no current member records or category controls exist. Administrators should assign the category explicitly. Do not infer it automatically from sex, age, or marital status.

**Pending Approval:** church rules for overlapping eligibility, age transitions, and category changes. Members need no login account to be registered or checked in. The prototype's promise of future member “account verification” conflicts with this requirement and needs a later source change; staff review can verify a member claim without creating an account.

## Completion expectations

- Approved information replaces placeholders without inventing church facts.
- Management actions save validated data and show loading, empty, error, and success states.
- No public check-in submissions are accepted; visitors cannot browse member records.
- Reports and exports respect the same permissions as their source records.
- See [Database](DATABASE.md) for proposed storage and [Security](SECURITY.md) for planned enforcement.

## Preview clarity milestone ? November 10, 2026

Login and check-in show upfront fictional-data notices and explicit preview action labels. Check-in completion states that no attendance was submitted or recorded, and clears entered page state. Login labels are associated with inputs; member/visitor choices expose their selected state. Module actions are disabled with an explanation, and financial copy no longer claims enforced access. TypeScript and production build pass. Browser interaction and responsive visual verification remain pending. These changes do not implement authentication or database protection.

## Frontend structure milestone

Dedicated administrative page components replace the generic conditional route renderer. Reports show an unavailable state; settings list configuration dependencies. Shared accessible controls and workspace composition support later features without adding a component library. Administrator identities can be provisioned later; this does not waive authentication, MFA, or database release gates.

## Approved public landing content update

The new landing brief supplies mission, vision, seven core values, four recurring service schedules, Cupang/Pandi/Bulacan location, and the Facebook destination. Those fields replace the earlier pending-content placeholders on the homepage. History, leadership, street address, phone, and email remain unconfirmed and are not invented. About/ministries/activities placeholders are replaced by the ordered foundation, worship, and visit sections. Check-in remains a local prototype. Header uses IRM Cupang and Check-in; the public footer no longer links to administrator login, whose route remains available.

## Admin shell status

IMPLEMENTED / VERIFIED by component tests: desktop collapse/re-expansion, accessible icon navigation/active route, compact drawer open/route close/Escape, focus trap/return, and scroll restoration. Fixed positioning and responsive geometry are implemented in CSS but require browser review. Admin titles use compact 24px/22px sizes. Feature specifications and test infrastructure exist; mock repositories, populated pages, and feature interactions remain PLANNED. The preview is still unauthenticated.

## Current admin demonstration status ? supersedes earlier empty placeholders

All six admin modules now live under feature folders and remain PROTOTYPE. Dashboard has date-filtered derived summaries and activity; Members has search/category/status filters and details; Attendance has session selection, member/visitor rows, and empty sessions; Giving has fund/date filtering, posted totals, draft labels, and transaction details; Reports has category-filtered tables and membership distribution; Settings shows read-only approved public configuration and honest security status.

Every data screen explicitly labels fictional demonstration data. No real personal details, financial authority, persistence, Supabase writes, online payments, CRUD, or exports are implemented. Shared fixtures and isolated repositories support future replacement only after backend approval. Previous restrictions against fabricated production figures remain; these explicitly labeled demonstration fixtures are authorized by the admin architecture milestone.

## Sprint 1 ? Members prototype

IMPLEMENTED / VERIFIED by automated tests: fictional member creation, editing, archive/restore, required approved category, name/date validation, immutable IDs, cancellation/Escape, focus return, directory/filter/detail updates, route-remount retention, and shared repository reads. Date added uses the Asia/Manila calendar. No contacts or destructive delete are enabled. Reload discards all changes. Browser responsive checks, backend validation, authorization, persistence, and audit logging remain unverified or planned.

## Members integration stage

IMPLEMENTED: connected Members list/add/edit/archive/restore through Supabase, input validation, generated row mapping, revision-aware writes, pending/error states and reload. VERIFIED through component/repository tests, existing database tests, and anonymous hosted REST denial (401). Browser authenticated end-to-end persistence and production privacy/retention/backup gates remain pending. Other workspaces remain demonstration prototypes and do not summarize live Members. No hosted fixture uploads are performed.

## Member details and Sprint 2

IMPLEMENTED / VERIFIED by automated tests: dedicated connected member-detail route, not-found handling, detail editing/status changes, and directory links. Attendance remains PROTOTYPE: create/open/close sessions, review fictional claims, explicitly match demo members, reject with reasons, prevent duplicate attendance, and correct subjects while retaining before/after snapshots and fictional reviewer/time/reason. Public check-in remains disconnected. Browser visual review and hosted attendance implementation remain pending.
