# Specs 002 and 003 Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans task-by-task. Track outcomes using the numbered spec checkboxes.

**Goal:** Bound attendance and report downloads while preserving current outcomes.

**Architecture:** Add authorized read-only PostgreSQL RPCs. Reuse existing forms, query cache, controls, and export endpoint. Keep previously approved Spec 001 edits in place and uncommitted.

**Tech Stack:** React, TypeScript, Supabase/PostgreSQL, TanStack Query, PGlite, Vitest, Playwright.

**Specs:** [002](../../specifications/improvements/002-attendance-loading.spec.md), [003](../../specifications/improvements/003-report-query-performance.spec.md).

## Constraints and review focus

- Follow docs/AGENTS.md, feature-workflow.md, and testing/e2e.md. No new dependencies, hosted writes, commits, pushes, or deployment.
- Keep empty/error/loading states, filters/focus, exports, autosave acknowledgment, cache privacy, and exact monetary values.
- Review page boundaries, stale responses, double submissions, changed group/period filters, missing services, Unicode names, invalid parameters, and denied access.
- Work in the current checkout, preserving Spec 001 changes. User has authorized implementation; no additional design approval is needed.

### Task 1: Database contracts, RED then GREEN

**Files:** `src/test/database/readPerformance.test.ts`, additive migrations `20261122001400_attendance_roster_page.sql` and `20261122001500_report_page.sql`, `src/types/database.generated.ts` (explicit pending local RPC contracts).

- [x] Write real PostgreSQL tests for `list_service_roster` and `church_report_page`, including literal expected totals, page bounds, zero/one/many rows, permissions, invalid filters, and dates.
- [x] Run and observe failures because RPCs do not exist.
- [x] Implement read-only functions with explicit active-admin checks, locked search paths, bounded sizes, deterministic order, and narrow execute grants.
- [x] Pass the tests and declare the local RPC types without connecting to a hosted project.

### Task 2: Spec 002 attendance integration

**Files:** attendance service/types/hooks/page/table, relevant attendance tests, export integration, E2E fixture/scenarios.

**Interfaces:** `rosterPage(serviceId, {search,group,page,size})` returns `{members,records,total,page,memberTotal,presentTotal}`. Page size 20. Cache roster pages under the service's existing attendance records prefix.

- [x] Add failing bounded-browser and loading/filter/export regressions.
- [x] Wire the roster RPC, server filters/pages, stable filter controls, global totals, confirmed-write invalidation, and complete filtered exports.
- [x] Update injected component repositories to the new contract, retaining behavioral assertions and privacy checks.
- [x] Pass attendance service/component/browser checks and record the bounded workload.

### Task 3: Spec 003 report integration

**Files:** analytics service/types/report page, report tests, E2E fixture/performance assertions; retire `apiReportSeries` and browser-only aggregation after SQL equivalence passes.

**Interfaces:** `report(month, page = 1)` returns the existing report plus `attendeeTotal` and `attendeePage`; `topAttendees` contains only the requested ten rows.

- [x] Add/adjust regressions for bounded requests, page/period changes, exact weekly values, and errors. Observe RED before implementation.
- [x] Use one `church_report_page` request and server page metadata. Preserve chart/PDF/export semantics.
- [x] Remove superseded detailed downloads and aggregation tests only after equivalent SQL tests pass.
- [x] Pass focused tests and compare report request count and response bytes with the pre-change workload.

### Task 4: Verification and review

- [x] Run full Vitest, typecheck, runtime typecheck, production build, full local E2E, and deliberate browser mutation checks.
- [x] Independently review complexity, correctness, security, and all pending migration assumptions. Address important findings and verify fixes.
- [x] Update numbered specs with evidence and pending hosted deployment steps. Leave all work uncommitted.

## Execution record

- Pre-flight: both slices use existing auth/cache/export conventions but own independent read RPCs. No schema or write-policy change is planned. Prior Spec 001 verification: 418 tests and 45 browser scenarios passed.
- Ruling: preserve the original `church_report` API, and recalculate a summary on ranking-page changes instead of introducing another endpoint/cache. This costs some database work per page but keeps one bounded request and a small frontend change.
- Baseline captured before frontend integration: the existing report workload made 10 business-data requests totaling 678,076 response bytes. The same workload after enriching the compatibility fixture made 10 requests totaling 678,338 bytes; use the latter for the final like-for-like comparison. This is a simulated 100 ms API latency workload, not a hosted benchmark.
- Task 1: six real PostgreSQL tests failed for missing functions, then passed after migrations 014/015. Tests compare existing summary formulas, exact decimal weeks, zero/future periods, bounded pages, filters and access denial.
- Task 2/3 RED: browser scenarios observed full-roster loading instead of the new RPC and ten report requests instead of one. Connected frontend integration and focused HTTP/component tests passed afterward.
- Review: independent reviewer found two page-reset defects (returning to a previous filter/period restored its old page). Added round-trip browser regressions, observed failures, then reset page state in filter/period handlers. Keyboard regression also caught native disabled pagination losing focus; busy controls now expose aria-disabled and ignore repeated activation while preserving focus. Existing boundary-disabled controls remain unchanged.
- Ruling: replace the busy behavior in the shared Pagination primitive rather than creating separate attendance/report controls. This keeps both workflows accessible; full regression coverage includes other consumers of Pagination.
- Browser synchronization correction: the late-response test now waits for the actual roster request before signing out. An earlier version could sign out during the preceding service read and wait forever for a roster request that never started.

## Final verification

- Spec 002 comparison: temporarily restored the three original roster UI/hook files, ran the 1440 px regression against the same fictional workload, recorded 15 business-data requests / 1,520,351 response bytes / 4,361 ms sample readiness, and observed the bounded-RPC assertion fail. Restored all optimized source immediately.
- Spec 002 optimized workload: 2 requests / 7,641 response bytes at both 390 px and 1440 px. Sample readiness was 1,049 ms and 1,097 ms respectively. These single local lab samples do not establish hosted latency; the durable budgets enforce bounded request/payload/row counts.
- Spec 003 same-fixture comparison: 10 requests / 678,338 bytes before, 1 request / 2,547 bytes after. Final lab readiness sample: 1,040 ms. No raw giving/attendance dataset is fetched for report rendering.
- `npm.cmd test -- --maxWorkers=2`: 420 tests across 62 files passed (140.70 seconds).
- `npm.cmd run test:e2e`: all 51 browser scenarios passed, including mobile/desktop roster/export and keyboard, error, logout, and period/page regressions. Browser suite ran outside the sandbox because the sandbox prevents the local browser/server setup from completing. Fixture isolation and external-request blocking remained enabled.
- `npm.cmd run typecheck`, `npm.cmd run typecheck:runtime`, `npm.cmd run build`, and `git diff --check`: passed.
- Review: independent complexity/correctness/security review found two P2 page-reset issues. Both were fixed and covered by passing round-trip browser regressions. No other material findings, no deferred review findings. Re-review was not needed after the test-driven fixes.
- Delivery: completed local source only. No dependencies, hosted data, migrations on a hosted database, commits, pushes, or deployment were performed. Existing Spec 001 edits remain intact. Apply/review migrations 014 and 015 in isolated staging, regenerate types, verify hosted acceptance, then deploy the dependent frontend.
- Beginner explanations and future numbered-spec tracking are recorded in docs/AGENTS.md and the improvement spec index. Future work starts at Spec 004.
