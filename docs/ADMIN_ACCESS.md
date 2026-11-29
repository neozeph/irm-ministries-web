# Administrator access implementation specification

## Current approved invitation flow — November 29, 2026

The owner approved removing the second activation step: the System Operator invites, the recipient completes verified invitation/password setup, and first acceptance activates the profile atomically with audit history. Only the active System Operator may invite/deactivate/reactivate administrators. Deactivation preserves history and repeat setup cannot restore revoked access. The migration changes no existing accounts in bulk. Staging migration 024 is applied; matching frontend/email publication and controlled hosted acceptance remain pending. This supersedes the earlier separate-approval workflow below. See [improvement 030](specifications/improvements/030-invitation-activation-toasts.spec.md).


## Approved User Management policy and local implementation — November 15, 2026

Only a privately designated, currently active System Operator may invite/resend/cancel or activate/deactivate administrators. Other active administrators may view a narrow paged account list; list email visibility is not approved, so no email is returned. All activated accounts remain trusted administrators with existing permissions; no Treasurer/Leader/Pastor/Secretary roles or MFA changes are introduced. The local `/admin/users` feature, service-only Edge boundary and forward migration `20261115000900_user_management.sql` implement this policy locally. Provider request success, invitation acceptance and explicit activation are separate. Self-deactivation remains blocked pending a separate decision. Deactivation denies subsequent protected database requests but does not revoke provider sessions; cancellation blocks application acceptance/activation, not already emailed provider links. Historical proposals and priority-only notices below are superseded for this scope. Nothing is deployed or remotely applied; production remains HOLD. See [implementation, bootstrap, limitations and staging handoff](reports/USER_MANAGEMENT_IMPLEMENTATION.md).

## Historical priority — November 14, 2026 (superseded)

User Management is now the next core priority, replacing the earlier dashboard-invitation deferral as a scheduling decision only. Account listing, invitations/statuses, activation/deactivation and role assignment are not implemented. Invitation/manager authority, last-admin protection and deactivation behavior require PM decisions before any new server permissions or schema work. Trusted administrators only is the initial proposal; Treasurer/Fellowship Leader/Pastor/Secretary permissions remain undefined. Existing password-only policy and active-profile enforcement are unchanged. See [P1-03 assessment, proposal and approval questions](reports/P1_03_CHECKIN_REMOVAL_USER_MANAGEMENT.md).
## Current owner-approved policy ? November 10, 2026

The owner explicitly requested password-only administrator login after completing invitation setup. Mandatory MFA statements earlier in this document are superseded. Migration 20261110000200 removes the aal2 requirement from the private active-administrator helper; anonymous, missing-profile, inactive-account, profile-write, audit-write, and deletion restrictions remain. Existing authenticator enrollment is retained but is not challenged by the login flow.

The verified owner profile is active. Login now uses Supabase signInWithPassword; AdminGuard verifies the Auth user and current profile before rendering the admin subtree, rechecks on auth events/foreground return, and blocks uncertain access. Sign out is available in the workspace. Invitation setup now completes after setting a password; no authenticator enrollment is required. Member/attendance/giving/report screens still use fictional data, not live database records. Password recovery, hosted end-to-end browser testing, real member repository integration, and release privacy/backup gates remain pending.


Status: **PROPOSED — prepared November 10, 2026; implementation and owner decisions pending.**

Owner approval now covers the four-table foundation and the owner as first administrator/trusted project operator. The migration and limited bootstrap template are tested locally; hosted application, authentication flows, and settings remain pending. The frontend remains an unsecured demonstration; real data collection is not permitted. Git is now initialized. This approval does not settle every later invitation, retention, or recovery decision below.

## Objective and scope

Provide invite-only access for a small number of approved administrators, with MFA and database enforcement of current account status. Keep members separate from Auth accounts. Do not add staff roles, member self-service, public registration, financial authority, member CRUD, or attendance intake in this milestone.

The first implementation should cover the minimum profile and audit schema, trusted provisioning, login, invitation acceptance, MFA setup/challenge, password recovery, logout, session renewal, and protected navigation. Business tables and their operations remain denied until separately approved and tested.

## Decisions required before implementation

Recommendations below are proposals, not recorded church approvals.

| ID | Owner decision | Proposed starting point | Blocks |
| --- | --- | --- | --- |
| A1 | Name the trusted project operator and first administrator | Verify both identities outside the application; never bootstrap from public signup | Initial provisioning |
| A2 | Who may invite, activate, and deactivate administrators? | Operator-managed provisioning initially; defer dashboard invitations until authority is approved | Provisioning endpoint authorization |
| A3 | Approve MFA method and lost-factor recovery owner | TOTP; operator-assisted identity verification, temporary deactivation, and audited recovery | MFA and recovery rollout |
| A4 | Approve password and session settings | Minimum 12 characters; confirm supported password protections and session limits against the selected Supabase plan | Auth configuration |
| A5 | Approve deployment origins and callback destinations | Explicit development/staging/production allowlists; no caller-supplied redirect URLs | Invitations and recovery |
| A6 | Approve profile display-name collection and audit retention/access | Minimal display name; operator-only audit access initially; no routine account deletion | Schema and privacy review |
| A7 | Approve last-administrator protection | Reject routine removal of the final active administrator; operator recovery is a separate documented procedure | Deactivation operation |

Financial permissions, member fields, visitor retention, and backups remain separate decisions. No administrator-access approval implicitly enables giving or real church records. Production release also requires the existing privacy and restore gates in SECURITY.md.

## Minimal proposed database contract

All names and types below require schema approval before SQL is generated. Use UTC `timestamptz` values and display dates in Asia/Manila.

| Entity/field | Proposed constraint and purpose |
| --- | --- |
| `profiles.id` | UUID primary key; stable application identity |
| `profiles.auth_user_id` | Required unique UUID reference to `auth.users.id`; reject deletion of a referenced Auth user in the initial scope |
| `profiles.display_name` | Required trimmed nonempty text, proposed maximum 100 characters; approval A6 required |
| `profiles.is_active` | Required boolean, default false; only a trusted approved operation changes it |
| `profiles.created_at`, `updated_at` | Required server-maintained timestamps |
| Optional member association | Defer the column until the member table is approved; later use a nullable unique foreign key |
| `audit_logs.id`, `occurred_at` | UUID primary key and server-maintained event time |
| `audit_logs.actor_profile_id` | Nullable reference with deletion restricted; null only for a trusted operator/system event |
| `audit_logs.actor_kind`, `operator_reference` | Validated actor kind; durable non-secret operator reference required for operator actions |
| `audit_logs.action`, `target_profile_id`, `operation_id` | Controlled action names, stable target reference, and correlation identifier |
| `audit_logs.reason`, `change_details` | Required reason for access changes/recovery; allowlisted previous/new access values, excluding secrets and unnecessary personal data |

No browser writes to profiles or audit logs. No automatic administrator creation trigger on Auth signup. Do not use editable user metadata, email-domain matching, or a client-supplied user ID to grant access. Default inactive profiles are a fail-closed state; activation is explicit and audited.

Application profile changes and audit entries must commit in one database transaction. Auth administration and email delivery are external operations and cannot share that transaction: track their attempts/outcomes with the operation ID and reconcile partial failure. Never describe an invitation email as delivered merely because a profile transaction committed.

## Authorization contract

For protected business operations require a valid user identity, a matching currently active profile, and JWT assurance `aal2`. Re-read profile status through database enforcement on every statement; never rely solely on cached frontend state or an access token's profile claims. A deactivation committed before a new request must deny that request even with an unexpired token. It cannot retract records already downloaded or cancel every in-flight transaction.

| Caller | Own access-status check | Protected business data | Profile/access changes | Audit history |
| --- | --- | --- | --- | --- |
| Anonymous | Denied | Denied | Denied | Denied |
| Authenticated, no profile | No profile returned | Denied | Denied | Denied |
| Inactive profile, any assurance | Own ID and inactive status only | Denied | Denied | Denied |
| Active profile, `aal1` | Own ID and active status only | Denied | Denied | Denied |
| Active profile, `aal2` | Own ID and active status only | Only separately approved operations; none enabled here | Trusted operation only, subject to A2 | Denied initially |
| Approved operator/server operation | Only its defined purpose | No general-purpose data proxy | Explicit operation plus audit | Restricted operational review |

Expose only the caller's minimal access status before MFA so setup and denial screens can work without disclosing other profiles. Prefer a narrowly scoped status operation; revoke ordinary table access rather than granting broad `SELECT` for this exception. Status comes from the authenticated identity, never a supplied target ID.

RLS and grants must cover every exposed protected table and every operation. Keep helper functions in an unexposed schema, pin their search path, restrict execution grants, and review any elevated privileges. Avoid recursive profile policies. MFA must be a condition of every applicable allow policy; another permissive policy must not accidentally bypass it. Views, RPCs, Storage, and server functions need independent review before exposure. Privileged server clients bypass ordinary RLS and must explicitly enforce caller identity, current approval, assurance, and operation scope.

## Authentication and session flows

1. On startup, show a loading state while resolving the session, own access status, and assurance. Do not render private content during uncertainty.
2. No session leads to login. A missing/inactive profile leads to access denied with logout available. Network/status errors lead to retry and logout, without retaining private views.
3. An active account at `aal1` reaches only MFA enrollment or challenge. Enroll and verify the factor before requesting a fresh session and rechecking assurance. Authenticated does not mean authorized.
4. An active account at `aal2` can enter the workspace. Backend policies still enforce every future protected data operation. Giving remains unavailable until separately approved.
5. On renewal, foreground return, or user change, re-evaluate access. On logout, expiry, denial, or account switch, clear private state immediately, discard stale in-flight responses, and prevent cached content from reappearing. Report remote logout failures without restoring private UI.

Proposed public Auth routes: `/admin/login`, `/admin/auth/callback`, `/admin/recovery`, and `/admin/mfa`. Guard the existing `/admin` subtree. These routes are proposed, not currently present except login. Keep post-login destinations within an explicit local allowlist and remove sensitive callback parameters after processing without logging them.

## Provisioning and deactivation

The operator verifies the approved recipient and records an operation ID. Issue an Auth invitation through a server-only administrative client using an approved callback. Create an inactive profile and record the result; if the Auth account is created but profile creation fails, access remains denied. A retry reconciles the same Auth identity and unique profile rather than creating duplicates. Do not auto-approve an existing Auth identity merely because its email matches an invitation request.

After acceptance and MFA verification, the approved authority explicitly activates the profile with a reason and audit entry. Verify the recipient identity before activation. Expired or repeated invitations must not create duplicate approval or reactivate a disabled profile. Failed delivery/retries need a visible operator outcome and defined resend handling.

For later server invitations, verify the acting administrator on the server with fresh identity validation, current active status, `aal2`, and approved invitation authority. Reject unapproved callers even when they possess a valid session. Validate payloads and rate-limit attempts. The operator bootstrap path is separate from this endpoint.

Deactivation changes profile status and records the audit entry atomically. Propose serializing active-administrator changes to enforce A7 under concurrent requests. Revoke sessions where supported, but database denial must not depend on revocation completing. Re-activation is a separate approved, audited operation; password recovery and invitation retries cannot activate an account.

## Password and lost-factor recovery

Password recovery uses Supabase Auth with generic request responses and an approved redirect. Expired, invalid, or reused links show a safe retry state. Password reset does not grant profile approval or bypass MFA. Return to the ordinary access-status and assurance checks after recovery.

Lost-factor recovery requires the A3 owner and identity-verification procedure. Proposed sequence: deactivate with audit, verify identity outside the application, perform a restricted factor/session recovery, require fresh MFA enrollment, then explicitly approve reactivation. Factor changes may not instantly invalidate all old tokens; retain inactive status throughout recovery. Never provide a public factor-reset or activation endpoint.

## Implementation sequence and affected files

1. Resolve A1–A7 and recover usable Git metadata. Obtain authorized hosted-state inventory without recording credential values.
2. Review the minimal schema and grants; approve migrations before generating them. Use an isolated Supabase environment for migration and direct API tests.
3. Implement profile/audit transactions, status lookup, and trusted operator provisioning. Generate database types from the verified schema.
4. Add focused session/access modules, Auth pages, and the route guard around `src/App.tsx`; connect `src/services/supabase.ts` and update login/layout behavior. Reuse existing styling and dependencies.
5. Exercise denial and recovery tests before enabling any record-management query. Synchronize REQUIREMENTS.md, SECURITY.md, DATABASE.md, ARCHITECTURE.md, and README.md with verified results.

Expected future additions: versioned `supabase/migrations/`, database-policy tests, trusted provisioning tooling, an Auth state module, route guard, callback/recovery/MFA pages, and focused Auth tests. Exact filenames should follow the implementation review rather than introduce a new framework.

## Acceptance tests for the future implementation

All cases below are **PLANNED, NOT RUN**. Use synthetic identities and an isolated environment. Record the command, actual result, and evidence for each test; route behavior alone never proves database protection. Repeat denial cases for direct REST/RPC access and every enabled protected table/operation. For selects, denial may be an empty result; assert that no protected rows or values are disclosed.

| ID | Scenario | Required result |
| --- | --- | --- |
| T1 | Anonymous or expired token requests nested admin routes and protected APIs | No protected UI or records; API reads/writes denied |
| T2 | Valid Auth account with no profile, including forged editable metadata | No access and no automatic profile approval |
| T3 | Inactive account with `aal2` and an unexpired token | Protected reads/writes denied after deactivation commits |
| T4 | Active account with no factor, or enrolled factor but only `aal1` | MFA setup/challenge only; all protected APIs denied |
| T5 | Active `aal2` account | Workspace allowed; only expressly enabled APIs succeed; giving and exports remain denied |
| T6 | Caller requests another profile or writes own status/audit | No other profile disclosed; no browser mutation succeeds |
| T7 | Unauthorized, inactive, or `aal1` caller invokes provisioning | Rejected before privileged Auth actions |
| T8 | Invitation accepted, repeated, expired, or interrupted between Auth/profile steps | Safe retry; no duplicates, implicit activation, or unauthorized access |
| T9 | Profile change fails or audit insertion fails | Both database changes roll back |
| T10 | Two concurrent attempts remove final active administrators | Approved last-administrator rule holds; operator recovery remains available |
| T11 | Invalid/reused recovery link, password reset, or lost-factor recovery | Safe error; no MFA or activation bypass; recovery audit retained |
| T12 | Logout, account switch, renewal failure, or delayed previous-user response | Private state cleared; stale responses discarded; safe retry/sign-in state |
| T13 | External callback/return URL or callback token in logs | Redirect rejected; no tokens/passwords in logs or audit |
| T14 | Public signup through direct Auth API | Disabled in the target environment; invitation flow still works |
| T15 | Grants, helpers, views, RPCs, and combined RLS policies inspected | No alternate path bypasses active-status and MFA checks |
| T16 | Keyboard and narrow-screen Auth flows | Labels, loading/errors, focus movement, and MFA/recovery controls usable |

Also require TypeScript validation, production build, relevant automated integration tests, and a documented rollback/recovery procedure. Auth settings and RLS must be verified in the deployment target before release. Existing backup-restore and privacy gates still apply before real records are accepted.

## Reference basis

Checked against official Supabase documentation on November 10, 2026. These references establish platform behavior, not verification of this project's hosted configuration:

- [Auth MFA and assurance](https://supabase.com/docs/guides/auth/auth-mfa)
- [TOTP enrollment and challenge](https://supabase.com/docs/guides/auth/auth-mfa/totp)
- [Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Server-only Auth admin API](https://supabase.com/docs/reference/javascript/admin-api)
- [Invitation API](https://supabase.com/docs/reference/javascript/auth-admin-inviteuserbyemail)

## Initial database implementation

The four-table migration and first-operator SQL template are implemented and tested in embedded PostgreSQL. See [setup instructions](setup/SUPABASE.md). The owner supplied project reference ypkqhakxndqtmnfwdwqa; the CLI currently requires login. No hosted migration, Auth user, MFA factor, or live frontend connection has been created by this local work. A1 is approved in principle; exact Auth identity is selected during trusted provisioning. Other decisions remain pending where relevant.

## Hosted migration verification ? November 10, 2026

Applied migration 20261110000100 to the owner-confirmed project ypkqhakxndqtmnfwdwqa after confirming the public schema and application migration history were empty. The remote dry run listed only this migration; no seeds, roles, or vault changes were included. All four tables exist with RLS enabled. Exactly five approved categories are present. Members and profiles both contain zero rows. Catalog privilege checks deny anonymous member reads, authenticated profile updates, audit inserts, and member deletion. Generated public-schema types are in src/types/database.generated.ts and the Supabase client uses them.

The first administrator is not provisioned yet. Frontend authentication/MFA, recovery flows, live member queries, and end-to-end hosted policy tests remain pending. The UI still runs demonstration data. Existing local auth config is not evidence of hosted signup/MFA settings.

## Initial invitation setup

The owner-approved first administrator invitation was accepted by Supabase and an inactive profile was inserted through an audited trusted operation. Mailbox delivery has not been verified. Auth site URL is now http://localhost:5173 and the exact setup callback http://localhost:5173/admin/setup is allowlisted; only those two remote settings changed. Hosted TOTP enrollment/verification were already enabled. The setup route verifies the Auth user session, lets the recipient set their own password, and enrolls/challenges TOTP. No passwords, session links, or MFA secrets are logged or committed. The server credential was used only in process memory.

Activation remains pending email acceptance and a verified factor. Login/session guards, live Members integration, password recovery, and hosted end-to-end verification are still pending; admin routes still show demo data. Do not treat this onboarding page as completed administrator access or production readiness. The Supabase client is initialized lazily so missing configuration does not break public pages.

## Complete authenticator removal ? November 11, 2026

Owner requested removal of authenticator setup and verification. Frontend enrollment/challenge code and related browser MFA calls are removed. Password-only login remains. The existing hosted factor must still be removed from the approved administrator in Supabase Authentication; this was not performed because broad secret-key retrieval was rejected by automatic approval review. Removing UI or disabling enrollment does not remove a hosted factor. The reset page explains this remaining operator action instead of requesting a code.
