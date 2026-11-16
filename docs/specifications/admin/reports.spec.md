# reports specification

## Connected membership reports — November 11, 2026

The `/admin/reports` route now renders MembershipReportsPage with authorized current membership records, category/status/date-added filters, inclusive range validation, category totals, member detail links, reset and refresh. No exports, historical snapshots, attendance totals or financial records are enabled. See [connected overview acceptance criteria](membership-overview.spec.md). The original demonstration report component below remains isolated for regression coverage and is not used by the production Reports route.

Status: PROTOTYPE ? feature-folder demonstration implemented; no backend implementation claimed.

Purpose: Administrative reporting visualization.

User story: as a preview user, I can inspect a realistic, clearly labeled demonstration workspace before backend integration.

Scope and expected behavior: Supported report filters alter both table and chart summaries. No unrestricted CRUD, persistence, exports, account provisioning, or backend authorization.

Data requirements: Membership/attendance/giving aggregations derived from shared fixtures. All fixtures are fictional and labeled demonstration data. Use stable IDs and cross-feature relationships, never real personal information. Contacts are excluded pending approval; sample financial currency/funds are illustrative, not church configuration.

UI states: populated, no matching results, no data, loading and recoverable error where repository requests apply. Search and filters have labels and keyboard access; reset recovers no-results states.

Validation: trim/case-normalize text search; reject invalid filter values or use safe defaults. Monetary totals must be derived from fixture values; posted corrections are not part of this phase. No form may imply records were saved to Supabase.

Acceptance criteria: approved interactions alter displayed fixture results; summaries match source records; explicit demo labeling remains visible; empty/error states offer recovery; routes remain unchanged.

Edge cases: zero matches, missing optional values, long names, zero/empty totals, unknown record IDs, and asynchronous errors/stale responses if introduced.

Testing: write behavior tests before implementation for initial rendering, supported filters, no-results/reset, details where supported, summary arithmetic, and relevant loading/error behavior. Shared fixtures must pass relationship/integrity checks.

Dependencies: admin shell, shared theme/UI, feature-owned repository, and consistent demonstration fixtures. Feature modules live under src/features/reports/ when implemented. No dependency on Supabase for this prototype.

## Milestone verification

Feature lives in `src/features/reports/` with colocated behavior tests and a feature-owned repository. Fixed demonstration dates are intentional, not live church activity. Loading/error recovery is shared through useDemoQuery and tested at the Members consumer. Browser geometry and real backend/security acceptance remain unverified. No CRUD, export, or account behavior is enabled.


## Reports refinement — November 12, 2026

Use compact-value light metrics, square two-column phone cards, positive-only type/method pie legends and PHP hover/focus tooltips. Render weekly giving (Monday-Sunday weeks clipped to the selected month, zero filled) before attendance in a paired equal-height row. Faithful Attendees is the scrollable bottom table with all ranked members rather than a ten-person UI cap. Exclude its names/table from the monthly PDF. The frontend enriches unchanged report RPC data from existing administrator-only tables; no migration. See [delivery and verification](../../sprints/reports-export-refinement.md) for implementation and validation.
