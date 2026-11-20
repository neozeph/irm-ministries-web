# P3-19 — Administrator read performance

November 19, 2026 (Asia/Manila). Local implementation and fictional-data verification. The user prioritized administrator speed after P3-18. The previously proposed broader hosted acceptance/recovery rehearsal remains pending, not completed by this slice.

## Changes delivered

| Area | Bottleneck found | Implemented change |
| --- | --- | --- |
| Dashboard | Downloaded every matching visitor registration in 500-row pages to calculate one count. | `src/services/apiVisitorAnalytics.ts` requests one exact filtered HEAD count, after the existing administrator check. RLS, inclusive date bounds and visitor-status filtering remain. Missing/invalid counts or errors never become a fabricated zero. |
| Reports data | Giving pages finished before attendance reads began, despite being independent. | `src/services/apiReportSeries.ts` overlaps those two reads after authorization. Each dataset retains ordered sequential 500-row pagination. Maximum dataset concurrency is two. Date/future-attendance filters, exact totals and error behavior remain. |
| Report rendering | The attendee ranking rendered every row at once. | `src/features/reports/ChurchReportsPage.tsx` renders ten rows per page using the existing pagination control. Later members remain accessible; period changes reset pagination and shrinking lists clamp the page. The underlying complete ranking/data/export inputs are not truncated. |
| Member search | Every character changed the server query. The surrounding loading component unmounted the filters during reads, losing focus and subsequent keystrokes. | `src/features/members/MembersPage.tsx` keeps the filter controls mounted, delays server search until typing pauses for 250 ms and changes only the results area to loading/error state. Local/demo filtering remains immediate. No previous-private-data placeholder cache was introduced. |
| Giving | Already used a ten-row server page and debounced search. | Measured as a control. No Giving mutation or permission code changed in this slice. |

No SQL migration, new dependency, remote database connection, live login, account reactivation, email, deployment, commit or push occurred. Existing application changes and historical source manifests were preserved.

## Workload and measurements

The real app/router/guard/SDK/query cache rendered against an isolated HTTP fixture with **5,000 fictional members**, including **1,200 visitors**, **1,800 receipts**, **2,000 attendance rows** and eight services. This is a stress fixture, not a claim about expected church size or real records. The browser date is fixed at November 19, 2026.

`e2e/admin-read-fixture.ts` uses the existing RPC/PostgREST shapes and projections. Each simulated business response has 100 ms deliberate latency. Other HTTP is isolated by the existing E2E fixture. Auth/session values are fictional; no credential is supplied or extracted. The exact-count response exposes Content-Range as the real cross-origin SDK contract requires.

The test visits Dashboard, Reports, Members and Giving and waits for actual loaded UI. It records business response bytes/calls, rendered table rows, concurrent series reads and final search input. Authentication/static assets are not included in the business-byte figures. This is a local development-browser/HTTP-fixture measurement, not a hosted PostgreSQL benchmark, production load test or Core Web Vitals assessment.

| Deterministic workload metric | Before | After |
| --- | ---: | ---: |
| Dashboard business calls | 4 | 2 |
| Visitor-specific calls | 3 row GETs | 1 bodyless HEAD |
| Dashboard business response body bytes | 109,491 | 2,688 |
| Dashboard response-body reduction | — | 97.5% |
| Reports business calls | 10 | 10 |
| Reports business response body bytes | 678,076 | 678,076 |
| Peak simultaneous report dataset reads | 1 | 2 |
| Rendered attendee body rows | 1,000 | 10 |
| Members first-page rows | 10 | 10 |
| Completed search input from typing “Fictional” | “F” | “Fictional”, focus retained |
| Member requests for the observed typing attempt | 2, with lost input | 2, with full input |
| Giving first-page rows / business calls | 10 / 1 | 10 / 1 |

Do not claim the before Member requests were ten: the baseline lost input and issued only the recorded two. The change fixes typing completeness and verifies a bounded request count. Do not claim Reports transfers less data: it overlaps requests and bounds DOM work, but still retrieves the same complete monthly rows.

Raw samples are in ignored `.staging/admin-read-before.json` and `.staging/admin-read-after.json`. The test also writes `test-results/admin-read-metrics.json`. Individual ready-time samples are diagnostic only; the durable claims above concern work/requests/data, not a guaranteed percentage speedup on a real host.

## Tests and review

- The baseline browser case failed the intended HEAD/concurrency/render/input budgets before application edits.
- New real-SDK visitor tests first failed against row downloading. They now verify exact count above the row cap, explicit zero, missing/negative/NaN rejection, read failure and inactive approval before any member request.
- New real-SDK report tests first failed because attendance waited for Giving. They now verify overlap using a controlled pending HTTP response, hand-derived weekly/ranking values, error propagation and denial before dataset access. Existing paging/future-attendance tests remain.
- The attendee pagination test first failed on the full ranking. It now verifies first, middle and last pages without dropping members, plus reset on month change.
- The browser fixture initially lacked an exposed Content-Range header. That was corrected at the HTTP boundary; application code was not weakened to accept an unavailable count.
- Final full local suite: **424 tests across 71 files passed**.
- Final full isolated browser suite: **38 scenarios passed**. The final larger-workload case also passed with an ordinary active administrator fixture, and its Members/Reports screenshots were visually inspected.
- Application/E2E typecheck, production build and whitespace checks passed. Dependencies and trusted Edge runtime code are unchanged; earlier same-day audit/runtime results are historical evidence rather than newly rerun checks.

The benchmark never exercises hosted write-drill scripts. To rerun its bounded case with the pinned browser installed:

```powershell
npm.cmd run test:e2e -- e2e/admin-performance.spec.ts --workers=1
```

The runner owns local port 4178 and refuses unrelated server reuse. Do not substitute a staging server or real tokens for the fictional HTTP boundary.

## Remaining limits and next targets

1. Measure real hosted latency and query plans with approved fictional fixtures before claiming PostgreSQL/index performance or changing schema. This work verifies less transfer and bounded rendering under the existing contracts.
2. Reports still downloads its complete monthly Giving/attendance input. If real scale justifies it, review a server-aggregation contract instead of arbitrarily limiting rows and corrupting totals/rankings.
3. Give save conflicts safe actionable categories and align the date-based Giving acceptance fixture. Those remain functional quality work, not resolved by faster reads.
4. Public pre-rendering/domain-specific SEO, backup recovery and operational release gates remain open as recorded in P3-16/P3-18.
5. Refresh the source/CI handoff for the combined performance work. P3-17's pinned `0ba93ea` delta is historical and cannot approve these uncommitted application changes. The user retains commit/push/PR control. Production remains HOLD.
