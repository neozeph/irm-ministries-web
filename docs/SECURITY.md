# Security approach

November 16 email acceptance: [P3-10](reports/P3_10_STAGING_EMAIL_ACCEPTANCE.md) passes controlled live invite/resend, cooldown, recorded idempotent results and cancellation with an inactive account. The user confirmed both Gmail messages and correct branding. Recovery-email delivery and successful hosted reissue of the prior recipient remain untested. PM staging sign-off and hosted CI are still open. Production HOLD.

Current reissue update: [P3-08](reports/P3_08_REISSUE_IMPLEMENTATION.md) implements audited failed-invitation reissue and applies migration 011 plus function version 2 to disposable staging only. Brevo host/rate settings are verified and credentials are user-reported corrected. The approved [P3-09 recovery](reports/P3_09_SCOPED_SMTP_RECOVERY.md) is applied: the failed SMTP attempt is reconciled with audit history preserved. Successful live delivery/resend remains open. Earlier counts/deployment notes below are historical. Production HOLD.

Current staging status: [P3-06](reports/P3_06_STAGING_ACCEPTANCE.md) verifies the deployed function with gateway JWT checks retained, invite-only Auth settings, owned disposable fixtures, actual concurrent database requests and scoped audit-failure rollback. The user confirmed the controlled-mailbox setup/read-only UI/logout path. No MFA or production change occurred. Successful live resend remains pending; earlier zero-account counts describe the initial P3-05 baseline, not the current fixture-populated staging project.

November 15 staging baseline: the separate staging project's 12 approved migrations are applied. Read-only postflight verified RLS on all eight public tables, restricted User Management/profile grants and no accounts or business records. [Execution evidence](reports/P3_05_STAGING_DATABASE_EXECUTION.md) records the limits: no Edge deployment, account setup, session/provider verification or production authorization is claimed.

November 15 dependency follow-up: Router is now pinned to patched `react-router-dom`/`react-router` 7.18.5. Fresh npm audits return zero known vulnerabilities. Earlier two-moderate Router findings below are historical; see [P3-04 evidence and verification boundaries](reports/P3_04_ROUTER_AND_CLEAN_CI.md). This does not complete hosted acceptance or production release gates.

## Approved User Management policy and local implementation — November 15, 2026

Only a privately designated, currently active System Operator may invite/resend/cancel or activate/deactivate administrators. Other active administrators may view a narrow paged account list; list email visibility is not approved, so no email is returned. All activated accounts remain trusted administrators with existing permissions; no Treasurer/Leader/Pastor/Secretary roles or MFA changes are introduced. The local `/admin/users` feature, service-only Edge boundary and forward migration `20261115000900_user_management.sql` implement this policy locally. Provider request success, invitation acceptance and explicit activation are separate. Self-deactivation remains blocked pending a separate decision. Deactivation denies subsequent protected database requests but does not revoke provider sessions; cancellation blocks application acceptance/activation, not already emailed provider links. Historical proposals and priority-only notices below are superseded for this scope. Nothing is deployed or remotely applied; production remains HOLD. See [implementation, bootstrap, limitations and staging handoff](reports/USER_MANAGEMENT_IMPLEMENTATION.md).

Current scope — November 14, 2026: public check-in is removed and no public intake endpoint is introduced. Private administrator attendance and member visitor-status analytics remain. User Management requires separately approved manager authority, invitations, activation/deactivation and backend enforcement; no role or Auth policy change is part of this removal. Historical check-in preview descriptions below are superseded. See [P1-03](reports/P1_03_CHECKIN_REMOVAL_USER_MANAGEMENT.md). Production remains HOLD.

## Latest authorized schema deployment — November 11, 2026

The user explicitly approved applying reviewed migrations 005–007 to the existing project. They are installed; the [execution record](setup/REVISION_II_DEPLOYMENT.md) supersedes older pending-deployment statements below. Administrator/account identities and existing business/audit records were preserved. Auth settings were unchanged. Anonymous REST requests to Dashboard, Report and Settings remain denied. Privileged restore/erase definitions were installed but never invoked. This limited approval does not certify hosted recovery/capacity or authorize frontend deployment; broader release HOLD remains.

## Revision II blocker-resolution candidate

**Production HOLD remains; no hosted operations were performed.** Local regressions verify active-admin-only backup/preview/restore/erase, anonymous/unapproved/inactive denial, exact erase confirmation, and transaction rollback when the final audit insert fails. SECURITY DEFINER functions retain pinned search paths; helpers are private. No service-role credentials are exposed to browsers. All active administrators currently have erase authority; church/PM must accept that scope or approve a complete permission design before release.

Application backups are sensitive plaintext personal/financial snapshots, exclude Auth/profiles/audit contents/credentials, and are not provider disaster-recovery backups. Use HTTPS and private encrypted storage with assigned recovery/retention ownership. Never log/publish/commit files. Browser restore state is released on cancel/success; no persistent backup cache is introduced. Custom encryption is deferred until key custody and lost-key recovery are designed. Independently test an intended recovery file in an empty isolated dataset before erase, including legacy contacts.

Strict server-side v1 validation and original-token browser checks now reject financial overprecision and malformed metadata/records. Size caps do not replace infrastructure time/request limits. Vite is patched to 6.4.5; two moderate Router package findings remain for PM risk review/major-upgrade planning. Full evidence, advisory links, local performance and remaining staging gates are in the [blocker resolution report](setup/REVISION_II_BLOCKER_RESOLUTION_REPORT.md).

## Revision II ? pending production deployment

Dashboard, monthly Reports, service roster, CSV/PDF exports, Giving Method, cached access verification and Settings/backup workflows are implemented and verified locally. Migrations 005?007 are **not applied to production**: automatic review requires explicit approval for privileged restore/erase deployment. New frontend contracts require that schema. No hosted records/Auth settings changed. [Project manager delivery report](sprints/revision-ii.md) and [deployment handoff](setup/REVISION_II_DEPLOYMENT.md) supersede older conflicting current-state notes below.

## Giving implementation ? November 11, 2026

Giving has active-administrator-only RLS and scoped read/save/delete functions with pinned search paths and explicit access checks. Anonymous table/summary access and direct browser writes/deletes are denied. Monetary/date/FK validation, stale-revision protection, idempotent create IDs and transactional audit snapshots protect receipt operations. The owner requested confirmed receipt deletion; append-only audit data remains protected. No Auth settings, account/profile data or unrelated policies changed. Hosted financial browser writes were not tested; complete that manual check with an intended receipt. [Delivery and verification limits](sprints/giving-records.md).

## Service attendance implementation — November 11, 2026

Services and attendance are now protected by current active-administrator RLS on every read/write. Anonymous and unapproved callers have no access; foreign keys and unique pairs prevent duplicate subjects and silent loss of referenced attendance. Attendance writes use explicit boolean upserts, no automatic retries, per-row pending guards and confirmed cache updates. Private-cache clearing suppresses late responses after account changes. The frontend has no correction/history editor or self-service attendance endpoint. No Auth/profile/configuration changes were made. See [verification boundaries](sprints/service-attendance.md); hosted authenticated browser persistence remains a manual release check.

## Owner-approved Members extension — November 11, 2026

Contact/address fields, additional member statuses, deletion and CSV export are now implemented. Delete is a narrowly scoped server function requiring active administrator approval and exact row revision; direct DELETE remains denied, and audit failure rolls back deletion. No account/profile deletion is exposed. CSV export makes a fresh authorized list request and suppresses late downloads after account-cache changes; values are escaped and spreadsheet formula prefixes neutralized. Downloads include personal information and require appropriate local handling. Existing privacy/retention/backup release gates remain. Auth settings and account/profile approvals were not modified. See [verification](sprints/workspace-refinement.md).

## Recovery implementation — November 11, 2026

Password recovery uses Supabase Auth's email/reset session workflow with a fixed same-origin callback, neutral request confirmation, verified user checks before rendering/submitting a password, twelve-character minimum and matching confirmation. It does not create/activate administrator profiles or change RLS. Private caches clear on entering recovery and after successful password change. The browser session is signed out locally; other-device session revocation is not claimed. Hosted callback allowlisting, actual mail/link behavior, and browser testing remain unverified. See [recovery specification](specifications/admin/password-recovery.spec.md).

Status: **Password-based administrator authentication implemented; data-management screens remain fictional prototypes. Production release gates are incomplete.**

## Current account-access policy

On November 10, 2026 the owner explicitly requested login without mandatory MFA, superseding the earlier MFA-required plan. Use email/password Supabase Auth and a current active internal profile. No public user is automatically approved. Existing authenticator enrollment may remain in Auth, but the application does not request a factor challenge. This reduces protection against compromised passwords; the choice is recorded as an owner decision.

The initial owner account completed email verification and has an active audited profile. Login uses signInWithPassword. AdminGuard verifies the Auth user and active profile before initial private rendering. Same-user renewal/foreground revalidation retains the resolved interface while checking; failure or denial clears private caches and closes the workspace. Identity changes close it immediately. Sidebar logout clears private data and sets a browser-local access lock before awaiting the provider. Failed provider logout is reported on the login screen; reload/private navigation remains blocked until explicit successful sign-in clears that lock. This is local UI privacy, not provider-token revocation or a substitute for database enforcement.

## Database protection

Applied migrations define profiles, member_categories, members, and audit_logs. All four tables have RLS enabled. The latest private.is_active_admin helper checks authenticated identity against a currently active profile, with no aal2 requirement. Authenticated approved users may read categories and read/insert/update members. Anonymous users have no member grants. Browser roles cannot write profiles/audits or delete members. Deactivation denies subsequent database operations even with a retained token. Data already downloaded cannot be retracted.

Audit triggers record member/profile before/after states in the same transaction; profile changes require an operator reason. Audit update/delete/truncate are blocked. Trusted server credentials bypass ordinary RLS and must remain server-only. Do not expose service keys through VITE variables, documentation, source code, or logs.

## Current implementation and limits

The hosted database contains the five approved categories; no demonstration people were uploaded. Administrator setup supports invitation-session validation and a password form. Supabase accepts the configured localhost:5173 setup redirect; hosted TOTP enrollment remains enabled but optional to this application's login policy. Public signup settings and later invitations still require release review; Auth registration alone never grants dashboard or database approval.

The application uses real Auth and connected Members persistence; the other management modules remain fictional in-memory demonstrations. Do not enter real member, visitor, or financial information yet. Public check-in sends/stores nothing. No live financial tables or permissions are enabled. Password recovery, additional-administrator workflows, session/recovery policy decisions, privacy/retention, export authorization, backup/restore tests, and monitoring remain incomplete.

## Verification

Embedded PostgreSQL tests cover initial schema/grants/auditing and the later password-only policy. Initial-migration MFA-denial tests describe the historical first migration; latest-policy tests explicitly allow an active aal1 administrator and deny deactivated access. Component tests cover missing-session denial, inactive-profile denial, active-profile access, and password submission/error handling. Hosted schema/grants and the owner profile are checked through trusted SQL. Browser login, session renewal, and hosted API tests using genuine user tokens remain pending; no password or factor code is requested in chat.

See [database](DATABASE.md), [access specification](ADMIN_ACCESS.md), and [setup](setup/SUPABASE.md). No current implementation is approval to release with real church data.

## Members persistence integration

Members now uses authenticated RLS-protected Supabase requests; other modules remain fictional prototypes. The adapter rechecks active approval, sends only approved fields, and uses revision predicates for updates. Network ambiguity does not cause automatic retry or fallback to local data; drafts remain available with instructions to reload. Anonymous hosted member REST access returned 401 in verification. No privileged key is used by the adapter. Real-data collection still requires privacy/retention and release gates; integration is not release approval.

## Client cache lifecycle

TanStack Query caches are memory-only. Authentication changes and denied access clear caches/toasts; cancelled queries and cache-generation checks prevent late pre-logout requests or mutations from restoring private data. Login mutation credentials are not logged and are reset after completion; mutation inactive retention is zero. These client controls supplement, rather than replace, RLS and active-profile checks.

## Complete authenticator removal ? November 11, 2026

Owner requested removal of authenticator setup and verification. Frontend enrollment/challenge code and related browser MFA calls are removed. Password-only login remains. The existing hosted factor must still be removed from the approved administrator in Supabase Authentication; this was not performed because broad secret-key retrieval was rejected by automatic approval review. Removing UI or disabling enrollment does not remove a hosted factor. The reset page explains this remaining operator action instead of requesting a code.
