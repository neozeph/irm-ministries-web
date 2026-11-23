# Spec 007: One dashboard summary request

**Status:** Verified locally, uncommitted. Hosted migration pending.

**Beginner explanation:** The dashboard currently asks for its summary and then separately counts visitor registrations. Including that count in the summary saves a network round trip and keeps all metrics in one database snapshot. Unused browser counting code can then be removed.

## Checklist

- [x] 007.1 Extend the existing authorized church_dashboard RPC with monthlyVisitors: unique member records with visitor status, registered from Manila month start through the dashboard date. Preserve existing fields and six-month giving trend.
- [x] 007.2 Use that count directly. Reject missing/invalid values instead of displaying an invented zero. Remove the retired visitor-count service and browser date/count helpers after checking every reference.
- [x] 007.3 Verify real SQL date boundaries, zero, counts beyond 1,000, inactive/anonymous denial, and unchanged existing dashboard metrics. Observe failures before implementing.
- [x] 007.4 Verify mobile/desktop dashboard values with real local SQL, one summary request, no direct member count request, and honest failed-read retry. Demonstrate a deliberate broken count fails.
- [x] 007.5 Complete typechecks, build, regression checks and independent review. Keep all earlier work intact and uncommitted.

## Plan and design

1. Add tests to existing readPerformance SQL and apiReadPages HTTP files. Update apiAnalytics unit tests to the new contract, retaining failures for unavailable summaries and six-month data. Run red.
2. Migration 017 replaces church_dashboard using migration 008's unchanged body plus monthlyVisitors in its JSON result. Keep the public function signature and existing active-admin guard/search_path/grants. This avoids another wrapper/RPC or a second browser query. No write behavior changes.
3. Remove loadMonthlyVisitors and its now-unused monthlyVisitors helpers/tests after moving coverage to SQL/HTTP. Update fictional benchmark payload and assertions to the new one-request contract. Extend the real-SQL browser fixture minimally for dashboard scenarios.
4. Run red/green browser checks, full regression, both typechecks and build, request read-only review, and finish the checklist. No dependencies, UI redesign, credentials, hosted writes, commit or deployment.

## Evidence boundary

Migration 017 remains unapplied to hosted environments. The app requires its new summary field. Pending migrations must be deployed/reviewed with the app before hosted acceptance. Tests use fictional Auth and embedded PostgreSQL; they do not certify hosted gateway/token verification or database timing.

## Implementation and verification evidence

- The existing authorized dashboard function now returns monthlyVisitors in the same SQL statement snapshot. The browser no longer performs the separate visitor HEAD/count request or its redundant access-check call.
- Removed the unused visitor-count service and date/count helpers with their implementation-specific tests. Coverage now exercises actual SQL results, the HTTP request boundary, invalid/missing counts, and browser outcomes. No remaining source/browser imports reference the retired modules.
- Before implementation, the SQL count assertion failed because the summary lacked monthlyVisitors. The new client/HTTP scenarios also failed against the former separate-request path. All 25 focused tests passed after implementation.
- Eight focused browser checks passed: three new dashboard-summary scenarios plus the existing benchmark and four image scenarios. Empty and 1,201-visitor results are verified at 390 px and 1440 px. A failed summary hides metrics until a successful retry. Each load makes one dashboard business-data RPC and no direct member request.
- Mutation check: changed the migration predicate from visitor to active. The real-SQL desktop browser test received 1 instead of 1201 and failed. The correct visitor predicate was restored before final regression.
- The foundation schema rejects future registration dates. An SQL assertion documents that rejection rather than bypassing the production constraint to seed an invalid future visitor.
- Independent read-only review found no actionable correctness, simplicity, security or cleanup issues. Hosted migration/gateway verification and execution-time measurements remain outside this local evidence.
- Full verification was initially prevented by an automatic approval-review usage-limit failure. It was resumed after the user requested continuation.

## Final verification

- Full unit/database suite: 425 tests in 60 files passed with npm test -- --maxWorkers=1 --reporter=verbose (232.80 seconds). This includes future-date rejection and real SQL visitor count assertions.
- Full browser suite: 70 scenarios passed (2.4 minutes).
- Application/browser typecheck, trusted-runtime typecheck, production build and diff whitespace check passed.
- No hosted writes, migration application, commit, push or deployment occurred. Deploy pending migration 017 with the application change before hosted acceptance.
