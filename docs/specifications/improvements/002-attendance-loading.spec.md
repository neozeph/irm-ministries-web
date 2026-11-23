# Spec 002: Attendance loading

**Status:** Implemented and verified locally. Uncommitted. Hosted migration/deployment pending.

**Beginner explanation:** Pagination means asking for one page of records at a time. Showing 20 members should require downloading about 20 members, rather than the entire directory. The database still counts everybody so the totals remain correct. Debouncing means waiting briefly after you stop typing before searching, so every letter does not trigger another request.

## Outcomes

- [x] 002.1 Fetch at most 20 roster members and their service-specific attendance per page, without downloading the full directory or attendance history.
- [x] 002.2 Search names and filter primary groups on the server, reset to page one on filter changes, and debounce typing by 250 ms.
- [x] 002.3 Show whole-service present/member totals independently of filters and visible page.
- [x] 002.4 Preserve confirmed checkbox state, duplicate-write protection, saving/error feedback, independent services, and protection against late results after logout.
- [x] 002.5 Export every matching member across all pages, with the existing CSV/PDF controls and logout download guard.
- [x] 002.6 Preserve empty, loading, retry, not-found, keyboard, and responsive behavior; keep filters mounted during page/search reads so focus is retained.
- [x] 002.7 Prove bounded reads with a 5,000-member browser workload and real local PostgreSQL tests, including unauthorized access and invalid filters.

## Implementation decisions

Add an authorized `list_service_roster` database function. It returns one roster page, relevant attendance, filtered count, and whole-service totals. Reuse existing controls and the filtered export endpoint. Invalidate roster queries after confirmed writes rather than maintaining a second browser copy of all records. Keep existing service-list behavior outside this slice.

No new dependencies, hosted writes, role-policy changes, or attendance write semantics. Deploy the additive migration before deploying the dependent frontend. Existing permissions and records must be preserved.

## Verification

Observe the new bounded-loading scenario fail before implementation, then pass. Verify filtering, pagination, save/reload, failure/retry, and complete export. Run full tests, typechecks, build, browser regressions, and independent correctness/security review. Record exact measurements and remaining hosted checks below.

## Results — November 22, 2026

With the same fictional 5,000-member/2,000-attendance workload and 100 ms simulated API latency, the prior implementation made **15 business-data requests totaling 1,520,351 response bytes** before the roster was ready. The optimized implementation made **2 requests totaling 7,641 bytes**: one service lookup and one 20-member roster page. This is approximately **99.5% less response data**. Both 390 px and 1440 px runs returned the same bounded payload. Measurements exclude application assets and separate authentication requests; they are not hosted performance guarantees.

The prior implementation was temporarily restored for the comparison. The regression failed because it did not use the roster RPC, then passed after the optimized source was restored. Request/payload budgets remain enforced by browser assertions.

Full verification: **420 tests across 62 files**, **51 browser scenarios**, application/browser typecheck, trusted runtime typecheck, production build, and diff checks passed. Browser scenarios verify server filters, round-trip page reset, acknowledged save/reload and totals, empty/retry states, all 5,000 CSV records, a filtered PDF, and a held roster response after logout. Independent review's page-reset finding was reproduced and fixed. Local PostgreSQL tests cover access denial and invalid filters.

**Additional concept:** Cache invalidation means marking a temporary saved answer as outdated. After a confirmed attendance write, the app refreshes roster pages and totals instead of maintaining a second full directory in memory. Pagination retains prior results only while moving between pages with the same filters, keeping controls mounted and keyboard focus stable.

## Deployment checklist

- [ ] Review and apply `supabase/migrations/20261122001400_attendance_roster_page.sql` to isolated staging before deploying this frontend.
- [ ] Regenerate database types from the migrated staging schema. The current type file explicitly declares the pending local RPC contract.
- [ ] Verify authorized/denied hosted reads, checkbox persistence, counts, filtered export, and realistic query plans before production approval.

The existing service-list date-filter/count implementation is unchanged. Large exports still use the existing paged export mechanism and accumulate the final file in browser memory; changing that is a separate spec.
