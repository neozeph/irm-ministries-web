# Spec 003: Report query performance

**Status:** Implemented and verified locally. Uncommitted. Hosted migration/deployment pending.

**Beginner explanation:** A report usually needs answers such as a weekly total, not every receipt used to calculate it. A database is designed to group and add records. Asking it for those answers reduces the amount of information sent to the browser. Rankings are also requested ten people at a time.

## Outcomes

- [x] 003.1 Replace browser downloads of detailed giving/attendance rows with one authorized report request per period/page.
- [x] 003.2 Calculate weekly giving in PostgreSQL, preserving Monday–Sunday weeks clipped to the month, zero weeks, leap years, and exact decimal sums.
- [x] 003.3 Return at most ten ranked attendees per page, with total/page metadata, deterministic count/name/ID ordering, and distinct services per member.
- [x] 003.4 Exclude future services using the Philippine calendar date. Preserve existing report metrics, filters, charts, PDF summary, and complete data exports.
- [x] 003.5 Reset attendee pagination when the period changes. Keep failures visible with retry, without substituting fabricated zero totals.
- [x] 003.6 Compare hand-derived SQL results and measured request/payload reductions using the existing fictional browser workload. Remove obsolete browser aggregation code only after equivalent database tests pass.

## Implementation decisions

Add an authorized `church_report_page` function. Reuse the existing monthly report formulas, move weekly grouping into SQL, and apply ranking limits before transmitting results. Request the selected period/page as one query. Recalculating the small monthly summary when changing ranking pages keeps the API simple; separate summary caching is deferred until measurement warrants it. Preserve the existing `church_report` function for older clients.

No new dependencies, payment behavior, finance permissions, or hosted changes. Deploy the additive migration before the dependent frontend. Local simulated-network measurements are not hosted latency guarantees.

## Verification

Observe a bounded-request regression fail first. Test exact totals, pagination/ties, empty/future periods, malformed filters, anonymous/inactive/unapproved denial, and server failures. Run full tests, typechecks, build, browser regressions, and independent correctness/security review. Record exact measurements and remaining hosted checks below.

## Results — November 22, 2026

The same fictional workload of 1,800 receipts and 2,000 attendance records previously required **10 business-data requests totaling 678,338 response bytes**. It now requires **1 request totaling 2,547 bytes**, approximately **99.6% less response data**. The browser receives six weekly values and ten ranked members rather than thousands of detailed records. The comparison uses the same 100 ms simulated API latency; response bytes exclude assets/authentication and are not hosted latency guarantees.

Local PostgreSQL tests compare the existing monthly metrics with the new function, check exact decimal weekly totals, clipped weeks and leap-year zero weeks, distinct service counts, deterministic ranking pages beyond ten people, future-service exclusion, malformed input, and access denial. Superseded browser aggregation and its exclusive tests were removed after the SQL equivalents passed.

Full verification: **420 tests across 62 files**, **51 browser scenarios**, both typechecks, production build, and diff checks passed. The bounded-request regression failed against the detailed-download implementation and passed afterward. Browser tests verify page/period round trips, preserved keyboard focus, error/retry behavior, and the absence of detailed report downloads. Independent review's period-reset finding was reproduced and fixed.

**Additional concept:** A regression test protects behavior that already works. We deliberately ran the new check against the old implementation to see it fail, showing that the test can detect the excess downloads. SQL checks protect the arithmetic; browser checks protect the actual user workflow.

## Deployment checklist

- [ ] Review and apply `supabase/migrations/20261122001500_report_page.sql` to isolated staging before deploying this frontend.
- [ ] Regenerate database types and verify the new RPC through the hosted Data API with authorized and denied sessions.
- [ ] Reconcile real staging chart/report totals and evaluate realistic query plans before production approval.

The older `church_report` function remains available. Summary values are recalculated when the ranking page changes to keep a single simple request; separate summary caching is deferred until measurements justify it.
