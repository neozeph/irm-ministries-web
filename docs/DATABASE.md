# Database design

November 16 email acceptance: [P3-10](reports/P3_10_STAGING_EMAIL_ACCEPTANCE.md) passes controlled live invite/resend, cooldown, recorded idempotent results and cancellation with an inactive account. The user confirmed both Gmail messages and correct branding. Recovery-email delivery and successful hosted reissue of the prior recipient remain untested. PM staging sign-off and hosted CI are still open. Production HOLD.

Current reissue update: [P3-08](reports/P3_08_REISSUE_IMPLEMENTATION.md) implements audited failed-invitation reissue and applies migration 011 plus function version 2 to disposable staging only. Brevo host/rate settings are verified and credentials are user-reported corrected. The approved [P3-09 recovery](reports/P3_09_SCOPED_SMTP_RECOVERY.md) is applied: the failed SMTP attempt is reconciled with audit history preserved. Successful live delivery/resend remains open. Earlier counts/deployment notes below are historical. Production HOLD.

Staging acceptance follow-up: [P3-06](reports/P3_06_STAGING_ACCEPTANCE.md) records fixture-populated hosted checks and current counts. The zero-account/business counts in the initialization note below describe its initial postflight. Staging now retains explicitly owned test identities and operation/audit evidence; member/attendance/Giving business records remain empty. No additional migration or production schema change was made.

November 15 staging update: the 12 approved migrations through `20261115001000_preserve_invitation_acceptance.sql` are now applied to the separate `irm-ministries-staging` project only. Earlier migration sources remain unchanged. Postflight verified RLS, User Management grants, the acceptance correction and zero account/business-data counts. See [execution evidence](reports/P3_05_STAGING_DATABASE_EXECUTION.md). Full hosted workflow acceptance remains pending; this does not change the existing project's schema or approve production release.

## Approved User Management policy and local implementation — November 15, 2026

Only a privately designated, currently active System Operator may invite/resend/cancel or activate/deactivate administrators. Other active administrators may view a narrow paged account list; list email visibility is not approved, so no email is returned. All activated accounts remain trusted administrators with existing permissions; no Treasurer/Leader/Pastor/Secretary roles or MFA changes are introduced. The local `/admin/users` feature, service-only Edge boundary and forward migration `20261115000900_user_management.sql` implement this policy locally. Provider request success, invitation acceptance and explicit activation are separate. Self-deactivation remains blocked pending a separate decision. Deactivation denies subsequent protected database requests but does not revoke provider sessions; cancellation blocks application acceptance/activation, not already emailed provider links. Historical proposals and priority-only notices below are superseded for this scope. Nothing is deployed or remotely applied; production remains HOLD. See [implementation, bootstrap, limitations and staging handoff](reports/USER_MANAGEMENT_IMPLEMENTATION.md).

Current scope — November 14, 2026: public check-in is excluded from the current release. Historical visitor-intake/session proposals below are not current schema requirements. Retain existing administrator services/attendance, member visitor-status analytics and all migrations. User Management storage/permissions require approved policy and a separately reviewed forward migration proposal; no schema changes are authorized here. See [P1-03](reports/P1_03_CHECKIN_REMOVAL_USER_MANAGEMENT.md).

## Current hosted schema — November 11, 2026

After explicit user approval, reviewed migrations **005–007 were applied** to project `ypkqhakxndqtmnfwdwqa`. Dashboard/Report RPCs, church settings, Giving v2, protected backup/restore/erase definitions and filtered exports now exist. Preexisting business-record counts/fingerprints, account/profile identities and prior audit IDs were preserved. Actual public types were generated from this schema; pending-declaration notes below are historical. Applied SQL files are immutable; use forward migrations for subsequent changes. See the [execution record](setup/REVISION_II_DEPLOYMENT.md). No restore/erase or frontend deployment occurred; broader release certification remains HOLD.

## Revision II blocker-resolution candidate

**Production HOLD remains.** Pending migration 005 retains legacy `save_giving` and adds `save_giving_v2` requiring an approved method. Legacy inserts leave method unknown; legacy edits preserve known methods. No existing receipt is assigned an invented method. Pending migration 006 validates raw JSON amounts before numeric(12,2), strict v1 metadata/record types/calendar timestamps, and 20 MiB normalized JSONB/50,000-row limits; merge conflicts, table locks, revision checks and atomic protected audit insertion remain enforced. Migration 007 is unchanged. Erase scope remains giving/attendance/services/members, preserving accounts/profiles/settings/fixed groups/audits.

Local pending TypeScript Giving row/write/return types now include method and both RPC contracts. Official target-schema generation/parity and hosted HTTP checks remain required. See the [blocker resolution report](setup/REVISION_II_BLOCKER_RESOLUTION_REPORT.md) for 194 passing tests and measured capacity limitations. Do not apply these candidate edits to already-applied migration IDs; use reviewed forward migrations if a target differs.

## Revision II ? pending production deployment

Dashboard, monthly Reports, service roster, CSV/PDF exports, Giving Method, cached access verification and Settings/backup workflows are implemented and verified locally. Migrations 005?007 are **not applied to production**: automatic review requires explicit approval for privileged restore/erase deployment. New frontend contracts require that schema. No hosted records/Auth settings changed. [Project manager delivery report](sprints/revision-ii.md) and [deployment handoff](setup/REVISION_II_DEPLOYMENT.md) supersede older conflicting current-state notes below.

## Giving receipt register ? November 11, 2026

Applied additive migrations 20261111000300_giving_records and 20261111000400_admin_listing_pages. giving_records stores UUID identity, optional restricted service/member FKs, required giving_date/type, numeric(12,2) positive amount, created_at and updated_at. Four types: Tithe, Offering, Love Gift, Pledge. Selected service date must match the actual receipt date; standalone receipts are permitted. Active administrators use scoped save/delete/read RPCs, revision checks, idempotent create IDs and transactional append-only audit snapshots. Direct browser writes/deletes and anonymous access are denied. This owner-requested editable receipt register supersedes earlier proposed posted-ledger restrictions for this module; accounting/payments remain outside scope.

Member/service server pages and bounded Giving selectors are authorized on every operation. Contact normalization only changes compatible legacy values; new/changed mobile numbers must be 11 digits starting 09. Existing account/member/service/attendance identities and records are preserved. [Schema/deployment evidence](sprints/giving-records.md).

## Service attendance contract — November 11, 2026

Applied `20261111000200_service_attendance.sql`: services(id,service_date,service_time,created_at), unique date/time; service_attendance(id,service_id,member_id,is_present,created_at,updated_at), unique service/member pair. FKs restrict deletion of referenced services/members. Missing records are treated as absent by joining the complete current directory. Active-administrator RLS permits service read/create and attendance read/insert/update; no anonymous or browser delete access. Attendance identity is immutable and updated_at is maintained by a trigger. No earlier hosted attendance tables existed; fictional demo records remain separate. Generated types and [deployment evidence](sprints/service-attendance.md) are current.

## Member management extension — November 11, 2026

Applied `20261111000100_member_management.sql`: nullable contact_number (up to 40 phone-format characters), nullable address (up to 500 characters), active/inactive/archived/visitor statuses, and restricted audited delete_member(uuid,timestamptz). Existing records remain intact. UI Group labels retain category_code/member_categories internally. Direct DELETE remains denied; only active administrators with the current row revision can invoke deletion. Account/profile data and Auth settings are untouched. Hosted counts remained 3 members, 1 profile, 1 Auth user. See [deployment evidence](sprints/workspace-refinement.md).
## Current owner-approved policy ? November 10, 2026

The owner explicitly requested password-only administrator login after completing invitation setup. Mandatory MFA statements earlier in this document are superseded. Migration 20261110000200 removes the aal2 requirement from the private active-administrator helper; anonymous, missing-profile, inactive-account, profile-write, audit-write, and deletion restrictions remain. Existing authenticator enrollment is retained but is not challenged by the login flow.

The verified owner profile is active. Login now uses Supabase signInWithPassword; AdminGuard verifies the Auth user and current profile before rendering the admin subtree, rechecks on auth events/foreground return, and blocks uncertain access. Sign out is available in the workspace. Invitation setup now completes after setting a password; no authenticator enrollment is required. Member/attendance/giving/report screens still use fictional data, not live database records. Password recovery, hosted end-to-end browser testing, real member repository integration, and release privacy/backup gates remain pending.


Status: **PROPOSED — pending verification and approval.**

The owner approved profiles, member_categories, members, and audit_logs. Migration `supabase/migrations/20261110000100_member_foundation.sql` now defines these tables and their constraints, grants, policies, and audit triggers. It has been exercised in embedded PostgreSQL; hosted deployment and Supabase Auth/API verification remain pending. The remaining entities below are still proposals. See [setup](setup/SUPABASE.md).

## Initial entities

The [administrator access specification](ADMIN_ACCESS.md#minimal-proposed-database-contract) expands the minimal profile/audit contract for the first access milestone. Its fields and constraints remain proposals; member links and business tables are deferred until their schemas are approved. Auth operations and email delivery require reconciliation rather than a claimed cross-service database transaction.

| Proposed table | Purpose and important fields |
| --- | --- |
| `profiles` | Internal administrator identity: ID, unique Auth user reference, display name, active status; optional unique member link |
| `members` | Church member record: ID, name, required category reference, membership status, timestamps; contact fields pending approval |
| `member_categories` | The five primary categories listed in [Requirements](REQUIREMENTS.md); unique category code and display name |
| `attendance_sessions` | A gathering: ID, title, date/time, check-in window, open/closed status |
| `attendance_submissions` | Unverified public claim: session, visitor/member claim, name, optional contact, privacy acknowledgment, review status, optional matched member and reviewer |
| `attendance_records` | Verified attendance: session, member or accepted visitor submission, attendance status, recorded time, correction attribution |
| `giving_funds` | Approved giving classifications: unique code, name, active status |
| `giving_transactions` | Contribution: fund, optional donor member, decimal amount, currency, date, receipt reference, posting state, optional reversal reference, recording administrator |
| `audit_logs` | Append-only history: time, actor, action, affected record, reason, and limited change details |

Use unique IDs, references that must point to valid records (foreign keys), and database validation. Detailed column definitions and SQL remain unapproved. No fellowship-group tables or multi-role structure are proposed for the initial system.

## Proposed relationships

- One category can contain many members; each member must have exactly one primary category. Enforce a required category reference, not a multi-category join table.
- One Auth account links to at most one administrator profile. A profile may optionally link to one member, and a member may have at most one profile. Creating a member never creates an account.
- One session has many submissions and verified attendance records.
- A submission may be matched to a member during review; the submitted name alone is not verified identity.
- Each verified attendance record represents either one member or one accepted visitor submission. Enforce exactly one attendance subject and prevent duplicate attendance for the same subject/session.
- An accepted submission can produce at most one verified attendance record; retain its source link for traceability.
- One fund has many giving transactions. A member may be linked to many contributions; anonymous giving has no member link.
- Audit entries may identify the acting profile. Preserve historical attribution when an account is deactivated or removed.

## Conceptual ER diagram

All relationships below are provisional; Auth users are managed by Supabase rather than a new application table.

```mermaid
erDiagram
    AUTH_USERS ||--o| PROFILES : authenticates
    MEMBERS o|--o| PROFILES : optionally_links
    MEMBER_CATEGORIES ||--o{ MEMBERS : classifies
    ATTENDANCE_SESSIONS ||--o{ ATTENDANCE_SUBMISSIONS : receives
    ATTENDANCE_SESSIONS ||--o{ ATTENDANCE_RECORDS : contains
    MEMBERS o|--o{ ATTENDANCE_SUBMISSIONS : matched_to
    MEMBERS o|--o{ ATTENDANCE_RECORDS : attends
    ATTENDANCE_SUBMISSIONS o|--o| ATTENDANCE_RECORDS : source
    GIVING_FUNDS ||--o{ GIVING_TRANSACTIONS : classifies
    MEMBERS o|--o{ GIVING_TRANSACTIONS : donor
    GIVING_TRANSACTIONS o|--o| GIVING_TRANSACTIONS : reverses
    PROFILES o|--o{ AUDIT_LOGS : actor
```

## Preservation and decisions

Archive member records rather than deleting referenced history. Preserve attendance corrections with the previous state, actor, time, and reason. Posted giving should be corrected by a linked reversal and replacement, not silent editing or deletion. Use decimal values rather than floating-point arithmetic for money.

**Pending Approval:** member/contact fields, category eligibility and transitions, whether historical category reporting is needed, visitor retention and matching rules, currency and fund list, correction rules, and account deletion behavior. Content-management storage is also pending a content inventory; it is deliberately not finalized in this initial schema. See [Security](SECURITY.md) for protection and recovery plans.

## Approved initial storage contract

Members use UUID identity, full_name, required category_code, active/archived status, date added, and timestamps. Categories use the five approved text codes. Profiles reference existing Auth users and default inactive; only trusted provisioning grants approval. No contact fields, attendance, giving, or content-management tables are created. Audit records preserve actors, affected identities, before/after values, reasons for profile changes, and operation IDs. Browser users cannot alter audit/profile records or delete members. Member CRUD grants require current active approval plus aal2 through RLS. No demo records are seeded.

## Hosted migration verification ? November 10, 2026

Applied migration 20261110000100 to the owner-confirmed project ypkqhakxndqtmnfwdwqa after confirming the public schema and application migration history were empty. The remote dry run listed only this migration; no seeds, roles, or vault changes were included. All four tables exist with RLS enabled. Exactly five approved categories are present. Members and profiles both contain zero rows. Catalog privilege checks deny anonymous member reads, authenticated profile updates, audit inserts, and member deletion. Generated public-schema types are in src/types/database.generated.ts and the Supabase client uses them.

The first administrator is not provisioned yet. Frontend authentication/MFA, recovery flows, live member queries, and end-to-end hosted policy tests remain pending. The UI still runs demonstration data. Existing local auth config is not evidence of hosted signup/MFA settings.
