# Supabase database foundation setup

## Password recovery setup — November 11, 2026

The frontend now implements `/admin/forgot-password` and `/admin/reset-password`. Add the exact `http://localhost:5173/admin/reset-password` URL to the hosted project's Auth → URL Configuration → Redirect URLs. The local config includes it; local TOML does not change hosted settings. Before deployment, allowlist the deployed HTTPS equivalent and verify the recovery email template respects the redirect. Use [the recovery acceptance steps](../specifications/admin/password-recovery.spec.md) to verify actual email delivery and password login. No recovery test email or hosted configuration change was performed for this stage.
## Current owner-approved policy ? November 10, 2026

The owner explicitly requested password-only administrator login after completing invitation setup. Mandatory MFA statements earlier in this document are superseded. Migration 20261110000200 removes the aal2 requirement from the private active-administrator helper; anonymous, missing-profile, inactive-account, profile-write, audit-write, and deletion restrictions remain. Existing authenticator enrollment is retained but is not challenged by the login flow.

The verified owner profile is active. Login now uses Supabase signInWithPassword; AdminGuard verifies the Auth user and current profile before rendering the admin subtree, rechecks on auth events/foreground return, and blocks uncertain access. Sign out is available in the workspace. Invitation setup now completes after setting a password; no authenticator enrollment is required. Member/attendance/giving/report screens still use fictional data, not live database records. Password recovery, hosted end-to-end browser testing, real member repository integration, and release privacy/backup gates remain pending.


Target supplied by owner: ypkqhakxndqtmnfwdwqa. Owner approved the initial four-table scope and acting as the first administrator/trusted project operator. No access token or database password is recorded here.

## Current deliverables

The versioned migration is in supabase/migrations/20261110000100_member_foundation.sql. It creates profiles, member_categories, members, and audit_logs; seeds only the five approved category names; denies anonymous access; requires a current active administrator profile and aal2 for member operations; and couples writes with audit inserts. No demonstration people or financial records are inserted.

Profiles and audit logs have no browser table grants. get_admin_access() returns only the caller's profile ID and active status, including at aal1 for MFA setup. A helper in the private schema enforces approval without recursive RLS. All security-definer functions pin an empty search_path. Member deletion, identity changes, and audit mutation are denied. Profile changes require an operator audit reason.

## Deployment sequence

1. In the project terminal run npx supabase login; finish the supported browser/token flow locally. Do not send tokens to chat or commit them.
2. Confirm the CLI can list the supplied project. Inspect migration history and verify the target is the intended empty development environment. Stop if tables/history differ; do not repair or reset a remote database blindly.
3. Link the supplied project using the installed CLI's documented syntax. Inspect help first: the installed CLI is version 3 and remote flags may differ from older examples.
4. Preview the migration with a remote dry run, then apply only the reviewed migration. Never use remote db reset. Capture the successful migration version and verify grants/RLS directly afterward.
5. Create the intended Auth user through the trusted Supabase dashboard. Verify its email. Use the reviewed operator SQL template in supabase/operations/provision_first_admin.sql with that exact Auth UUID and approved display name. Do not insert a dummy UUID or infer approval from editable metadata.
6. Configure invite-only Auth, approved local/hosted redirect URLs, strong passwords, and TOTP enrollment/verification in the target. These are not changed by the schema migration. Confirm lost-factor recovery ownership and exact session/password settings before release.
7. Implement and verify frontend login, MFA, recovery, logout, session renewal, access denial and route guards before connecting live member queries. Keep demo and live modes explicit and never upload fictional fixtures.
8. Generate database types only after successful hosted migration. Test through real anonymous, unapproved, aal1, active aal2, and deactivated sessions before accepting personal information.

## Verification evidence and limitations

Five tests run the actual migration in embedded PostgreSQL (PGlite). A small auth schema/function stub simulates Supabase auth.uid/auth.jwt, and anon/authenticated roles exercise SQL privileges and RLS. Tests verify anonymous denial; missing-profile/aal1 denial; aal2 access; category/name/date constraints; archival; no browser profile/audit access or deletion; atomic rollback on audit failure; append-only audit; and deactivation against a retained token.

This proves database behavior under that test harness, not Supabase Auth token validation, hosted API exposure, email delivery, CLI deployment, or end-to-end MFA. Docker is installed but the daemon is not running. Hosted verification remains pending CLI sign-in and project inspection. Existing frontend remains in-memory and unguarded; do not collect real records yet.

## Boundaries

Routine later invitations, last-administrator protection, account deletion, audit retention/recovery arrangements, and production privacy/backup gates still require their reviewed implementation. The operator template is intentionally limited to bootstrap; direct trusted SQL access is privileged and must not become a browser endpoint. Service-role credentials bypass RLS and are never browser configuration.

Platform references: [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [database migrations](https://supabase.com/docs/guides/deployment/database-migrations).

## Hosted migration verification ? November 10, 2026

Applied migration 20261110000100 to the owner-confirmed project ypkqhakxndqtmnfwdwqa after confirming the public schema and application migration history were empty. The remote dry run listed only this migration; no seeds, roles, or vault changes were included. All four tables exist with RLS enabled. Exactly five approved categories are present. Members and profiles both contain zero rows. Catalog privilege checks deny anonymous member reads, authenticated profile updates, audit inserts, and member deletion. Generated public-schema types are in src/types/database.generated.ts and the Supabase client uses them.

The first administrator is not provisioned yet. Frontend authentication/MFA, recovery flows, live member queries, and end-to-end hosted policy tests remain pending. The UI still runs demonstration data. Existing local auth config is not evidence of hosted signup/MFA settings.

## Initial invitation setup

The owner-approved first administrator invitation was accepted by Supabase and an inactive profile was inserted through an audited trusted operation. Mailbox delivery has not been verified. Auth site URL is now http://localhost:5173 and the exact setup callback http://localhost:5173/admin/setup is allowlisted; only those two remote settings changed. Hosted TOTP enrollment/verification were already enabled. The setup route verifies the Auth user session, lets the recipient set their own password, and enrolls/challenges TOTP. No passwords, session links, or MFA secrets are logged or committed. The server credential was used only in process memory.

Activation remains pending email acceptance and a verified factor. Login/session guards, live Members integration, password recovery, and hosted end-to-end verification are still pending; admin routes still show demo data. Do not treat this onboarding page as completed administrator access or production readiness. The Supabase client is initialized lazily so missing configuration does not break public pages.
