# settings specification

Status: PROTOTYPE ? feature-folder demonstration implemented; no backend implementation claimed.

Purpose: Configuration preview.

User story: as a preview user, I can inspect a realistic, clearly labeled demonstration workspace before backend integration.

Scope and expected behavior: Read-only configuration, no fake security toggles. No unrestricted CRUD, persistence, exports, account provisioning, or backend authorization.

Data requirements: Static approved public content and explicit not-connected security status. All fixtures are fictional and labeled demonstration data. Use stable IDs and cross-feature relationships, never real personal information. Contacts are excluded pending approval; sample financial currency/funds are illustrative, not church configuration.

UI states: populated, no matching results, no data, loading and recoverable error where repository requests apply. Search and filters have labels and keyboard access; reset recovers no-results states.

Validation: trim/case-normalize text search; reject invalid filter values or use safe defaults. Monetary totals must be derived from fixture values; posted corrections are not part of this phase. No form may imply records were saved to Supabase.

Acceptance criteria: approved interactions alter displayed fixture results; summaries match source records; explicit demo labeling remains visible; empty/error states offer recovery; routes remain unchanged.

Edge cases: zero matches, missing optional values, long names, zero/empty totals, unknown record IDs, and asynchronous errors/stale responses if introduced.

Testing: write behavior tests before implementation for initial rendering, supported filters, no-results/reset, details where supported, summary arithmetic, and relevant loading/error behavior. Shared fixtures must pass relationship/integrity checks.

Dependencies: admin shell, shared theme/UI, feature-owned repository, and consistent demonstration fixtures. Feature modules live under src/features/settings/ when implemented. No dependency on Supabase for this prototype.

## Milestone verification

Feature lives in `src/features/settings/` with colocated behavior tests and a feature-owned repository. Fixed demonstration dates are intentional, not live church activity. Loading/error recovery is shared through useDemoQuery and tested at the Members consumer. Browser geometry and real backend/security acceptance remain unverified. No CRUD, export, or account behavior is enabled.
