# dashboard specification

## Connected route — November 11, 2026

The `/admin` route now renders MemberDashboard with authorized Supabase membership totals, active/archived counts, Asia/Manila month additions, category breakdowns, eight recent additions, detail links and refresh. It shares the Members query cache and never mixes in fictional attendance or giving. See [connected overview acceptance criteria](membership-overview.spec.md). The older prototype below remains as an isolated demonstration component/test fixture; it is not the production Dashboard route.

Status: PROTOTYPE ? feature-folder demonstration implemented; no backend implementation claimed.

Purpose: Operational overview.

User story: as a preview user, I can inspect a realistic, clearly labeled demonstration workspace before backend integration.

Scope and expected behavior: Period filtering and working workspace navigation. No unrestricted CRUD, persistence, exports, account provisioning, or backend authorization.

Data requirements: Derived member/attendance/giving summaries and recent fictional activity. All fixtures are fictional and labeled demonstration data. Use stable IDs and cross-feature relationships, never real personal information. Contacts are excluded pending approval; sample financial currency/funds are illustrative, not church configuration.

UI states: populated, no matching results, no data, loading and recoverable error where repository requests apply. Search and filters have labels and keyboard access; reset recovers no-results states.

Validation: trim/case-normalize text search; reject invalid filter values or use safe defaults. Monetary totals must be derived from fixture values; posted corrections are not part of this phase. No form may imply records were saved to Supabase.

Acceptance criteria: approved interactions alter displayed fixture results; summaries match source records; explicit demo labeling remains visible; empty/error states offer recovery; routes remain unchanged.

Edge cases: zero matches, missing optional values, long names, zero/empty totals, unknown record IDs, and asynchronous errors/stale responses if introduced.

Testing: write behavior tests before implementation for initial rendering, supported filters, no-results/reset, details where supported, summary arithmetic, and relevant loading/error behavior. Shared fixtures must pass relationship/integrity checks.

Dependencies: admin shell, shared theme/UI, feature-owned repository, and consistent demonstration fixtures. Feature modules live under src/features/dashboard/ when implemented. No dependency on Supabase for this prototype.

## Milestone verification

Feature lives in `src/features/dashboard/` with colocated behavior tests and a feature-owned repository. Fixed demonstration dates are intentional, not live church activity. Loading/error recovery is shared through useDemoQuery and tested at the Members consumer. Browser geometry and real backend/security acceptance remain unverified. No CRUD, export, or account behavior is enabled.

## Revision III contract
Connected dashboard attendance uses the latest Sunday before today in Asia/Manila. Without an end time in the schema, today is not assumed complete. Distinguish no service, no attendance rows, and recorded attendance (including zero present). Count present members only. Show ten members ordered by creation time and id. Giving shows the current Manila month plus five preceding months, chronological and zero filled. Charts expose axes, grid lines, values and reduced-motion animation. Shared avatars use rounded rectangles; dashboard panels align responsively.

Follow-up: Recent Members shows actual saved status instead of the group badge. Charts, monthly values and member links provide restrained hover and keyboard-focus feedback, with reduced-motion transitions disabled. Migration 008 was subsequently applied under explicit user authorization; see the Revision III delivery record.
