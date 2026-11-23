# Spec 006: Bounded service period loading

**Status:** Verified locally, uncommitted. Hosted migration pending.

**Beginner explanation:** The Attendance date filter currently downloads attendance rows to count them. A database aggregate counts those rows where they are stored and returns only the service page and totals. The download should stay small as attendance grows.

## Checklist

- [x] 006.1 Add an authorized, read-only period-page SQL function with inclusive dates, stable ordering, exact totals, empty results, bounded pages and invalid-input checks. Preserve existing unfiltered API.
- [x] 006.2 Replace the filtered browser counting path with one RPC (remote procedure call, a request to a database function). Preserve UI, error states, member totals, and cache behavior.
- [x] 006.3 Verify real local SQL and HTTP request contracts. Observe red before implementation.
- [x] 006.4 Verify mobile/desktop filters, pagination/reset, empty results and failed-read retry in Playwright. Demonstrate a broken implementation fails.
- [x] 006.5 Run regression tests, both typechecks, build and independent read-only review. Record evidence and leave uncommitted.

## Plan and design

Use a new list_service_period_page(p_from date,p_to date,p_page integer default 1,p_size integer default 10) RPC in migration 016. Keep the deployed two-argument list_service_page unchanged to avoid ambiguous PostgREST overloads. A single optional-date overload would require changing the existing function contract. Browser counting retains the measured scaling problem, so the separate narrow RPC is the chosen approach.

1. Extend existing readPerformance SQL tests and apiReadPages HTTP tests, run red against current source.
2. Add migration 016 using the existing active-admin guard, empty search_path and explicit grants. Count presence only for the returned page. Replace only the range branch in apiAttendance.ts and declare the pending database type contract.
3. Extend the existing real-SQL browser fixture allowlist, and add focused period scenarios with actual services/attendance. Count business-data requests and reject direct attendance downloads. Check phone 390 px and desktop 1440 px.
4. Run full verification and review. No new dependency, UI redesign, write policy change, hosted writes, commit or deployment. Preserve all previous uncommitted specs.

## Deployment boundary

Migration 016 remains unapplied to hosted environments. Apply/review pending migrations and regenerate types before hosted acceptance. Local embedded PostgreSQL and fictional browser Auth do not certify the hosted gateway or token verification.

## Evidence

- Before implementation, two SQL tests failed because the period RPC did not exist, and two HTTP tests failed against the old multi-request path. After implementation, all 13 tests in the targeted SQL/HTTP files passed.
- All three focused Playwright scenarios passed. Each fresh database contains 1,200 members, 14 services (12 in November and two outside), and 14,000 present attendance records. November pages contain 10 and two services with exact 1,000/1,200 totals. The filtered response size is asserted below 4,000 bytes, with no direct table downloads.
- A deliberate production-source mutation bypassed the date-specific RPC. The desktop scenario failed at the expected 12-service pagination total. Source was restored before the full suite.
- Independent read-only review found no blocking simplicity, correctness or security issues. Unfiltered API and existing UI remain unchanged. The test proves bounded request/response traffic, not hosted database execution time.

## Final verification

- Full unit/database suite: 424 tests in 62 files passed with npm test -- --maxWorkers=1 --reporter=verbose (194.18 seconds). Updated the existing service-filter test from the retired table mocks to the RPC contract, retaining date/page/service/time/count assertions. Default reporter runs produced no progress, so the previously verified serial verbose configuration was used without changing project settings.
- Full browser suite: 67 scenarios passed (2.3 minutes).
- Application/browser typecheck, trusted-runtime typecheck, production build and diff whitespace checks passed. Typecheck was repeated after the legacy test update.
- No hosted migration, commit, push or deployment occurred. Pending migration 016 must accompany the application change.
