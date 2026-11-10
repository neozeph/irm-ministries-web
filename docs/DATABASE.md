# Database design

Status: **PROPOSED — pending verification and approval.**

No SQL files or migrations were found in the local project. The hosted database was not inspected. This document does not claim that any application tables exist. Names, fields, relationships, retention, and migration details must be reviewed against the actual Supabase project before implementation.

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
