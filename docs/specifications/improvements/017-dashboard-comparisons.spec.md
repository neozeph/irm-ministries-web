# 017: Comparable dashboard periods and independent chart loading

Date: November 24, 2026. Local implementation verified. Migration applied and checked on staging. Frontend release and production migration remain pending.

## What changes

The old dashboard compares individual services, possibly on the same Sunday, and displays a full previous month's giving beside a partial current month. The new optional comparison fields provide explicit dates and unavailable-data states. The existing response fields remain available so older clients keep working. The frontend also accepts the older response until migration deployment.

- [x] Add `attendanceComparison`: aggregate service attendance for the latest Sunday before today and the date exactly seven days earlier. Do not substitute an older Sunday when the preceding week is missing.
- [x] Count attendance occurrences across services, not unique people across the entire day. A person attending twice contributes twice. If any service on either comparison date has no attendance rows, that day's total is unavailable. Recorded all-absent rows remain a valid zero. The schema has no finalized-roster state, so this checks record availability rather than certified roster completion.
- [x] Add `givingComparison`: sum receipts from the Manila month start through today and the same elapsed dates in the previous month, clamped to its last day. Future receipts are excluded from these comparison totals. No receipts means unavailable, since the schema has no confirmed-zero giving state.
- [x] Calculate currency differences in database numeric arithmetic. Display absolute peso changes, including when percentage calculations would be undefined.
- [x] Show increases green, decreases red, and equal/unavailable comparisons grey. Display actual dates beneath both comparisons.
- [x] Preserve administrator authorization and the single dashboard summary request. No browser download of raw attendance or giving rows.
- [x] Load dashboard charts independently with reserved loading space. Summary totals, recent members and primary actions render before the chart module finishes loading. Each chart has a local error boundary (a component that contains rendering failures), preserving the dashboard if a chart download fails. A Reload page action retries through a fresh page load.
- [x] Preserve legacy rendering when optional comparison fields are absent.

## Evidence

- Red/green SQL check: new comparison assertions initially failed because the old function returned no comparison fields. New migration passes month-end, mid-month, future-receipt, multi-service Sunday, missing attendance, all-absent zero and unauthorized-access checks.
- 23 tests pass across dashboard comparisons, database read performance, existing dashboard behavior and analytics API tests.
- 12 browser checks pass across existing responsive admin UX, SQL-backed dashboard summary and delayed chart loading. Four additional giving-state browser checks pass, including computed red/grey colors and 360px overflow checks. A fifth additional browser check confirms aborted chart downloads leave totals and actions usable.
- Application/E2E typecheck and production build pass.
- Desktop delayed-chart and 360px giving-comparison screenshots inspected. Existing route splitting and export-on-demand behavior remain.

## Performance result and limits

Before the change, deliberately delaying the chart module prevented the dashboard summary from rendering and failed the browser test. Afterward the same test shows the usable summary while both charts are still loading, then confirms loading clears after releasing the module. This removes chart download/parse work from the summary's dependency chain. Independent review found a rejected-import failure path, which was reproduced with a failing browser test and fixed with local chart error boundaries. It is not a measured production Core Web Vitals improvement.

Production build reports the separate chart chunk at approximately 425 KB, 122 KB compressed. Total chart code remains necessary when charts are viewed. No dependency was added.

## Release handoff

1. Apply `supabase/migrations/20261124001900_dashboard_comparisons.sql` to staging through the established migration workflow. It replaces only the authorized read function and adds response fields. It does not alter records or permissions.
2. Verify the staged response's comparison dates, known zero versus unavailable values, and access denial for inactive/unapproved callers.
3. Release the frontend to staging and verify real recorded Sunday and giving periods, mobile dates, and dashboard controls while charts load.
4. Apply the same migration and frontend through the production release workflow. Production and frontend deployment have not been performed.

## Staging application, November 24

The user explicitly requested application to the previously identified staging project `afzxkbamwjmrvnhgfozs`. The target-pinned dry run listed only `20261124001900_dashboard_comparisons.sql`, with no seeds or roles. Application succeeded, exit 0. A subsequent dry run returned `upToDate: true` and no pending migrations. The migration hash before and after application is `8573a26bae7c7495b35d5fea0825f62b7ee8d1be5c5651173a08d51199aae27c` (SHA-256).

Pre/post counts match: members 2, services 1, attendance rows 2, giving rows 1, audit rows 81. Anonymous execution remains denied by grant, authenticated execution remains callable with approval enforced inside the function, and security-definer mode remains enabled.

The [postflight query](../../../supabase/operations/verify_dashboard_comparisons.sql) ran inside an explicit PostgreSQL read-only transaction. It checked an existing active administrator's response using transaction-local claims, without returning that person's identity or business values. Both new comparison objects, legacy fields, today's Manila giving cutoff, seven-day Sunday spacing, and the installed migration record passed. A separate read-only transaction without administrator claims returned the expected `Active administrator required` error. No credentials, users, account grants, church records or Auth settings were changed.

The CLI's `--read-only` connection role cannot execute this administrator-only function. The successful function checks therefore used the administrator connection with `BEGIN TRANSACTION READ ONLY`, which enforces read-only at the database. This is SQL-level verification, not an authenticated browser/API acceptance pass. Frontend deployment remains separate.

Remaining work: production-device/network baselines, field LCP/INP/CLS measurement, and member/visitor historical comparisons if genuine snapshots are later supplied. No invented historical totals.
