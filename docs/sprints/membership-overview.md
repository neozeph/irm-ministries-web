# Sprint: connected membership overview

Completed November 11, 2026.

## Delivered

- Dashboard reads authorized Supabase Members through the existing query/service boundary: total, active, archived, additions in the current Asia/Manila month, all category counts, and eight recent additions with detail links.
- Reports uses the same current records and query cache, with category/status/inclusive date-added filters, range validation, totals, matching record links, reset and refresh.
- Confirmed member status changes update both screens through the shared cache. Loading/error states hide unavailable numbers; requests never substitute demonstration records.
- Existing theme, shared controls, table overflow handling, responsive metrics and workspace spacing are reused. Read-only connected pages have an accurate connection notice.
- Route pages remain thin; dashboard and reports retain their own components/derived-data functions. The original demo components remain isolated and tested; production routes use connected views.

## Verification

Ten new behavior/unit tests cover arithmetic, the Manila year/month boundary, stable eight-member recent ordering, safe loading/denial/retry, empty directory, detail destinations, combined inclusive filtering, inverted date ranges, reset/no matches and shared-cache mutation updates. The complete suite totals 72 tests across 27 files. TypeScript and production build pass. Browser responsive/keyboard presentation and live authenticated Supabase integration remain owner verification tasks; injected repositories prove frontend behavior without accessing hosted personal data.

## Deferred and next steps

- Authentication/recovery HTTP 429, alternative email-provider evaluation and hosted recovery verification are deferred. No account/profile/Auth/config changes were made.
- Attendance sessions, claim review and corrections remain in-memory demonstrations. Next implementation sprint should establish the protected attendance persistence contract: administrator-only sessions/records, atomic review/duplicate prevention, revision checks and audit reasons. Test RLS and migrations before applying any hosted change. Keep public intake disconnected until validation/rate limiting/privacy are ready.
- Giving persistence and financial reports await financial permissions and posting/reversal approval. Exports and historical membership snapshots are not implemented.
- No new dependencies, migrations, hosted operations, or real-member seed data were introduced.

Specification: [membership overview](../specifications/admin/membership-overview.spec.md).
