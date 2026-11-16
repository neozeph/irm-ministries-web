# Revision IV delivery — November 12, 2026

Implemented locally. No hosted migration, frontend deployment, production data change, or authentication change was performed. Existing Revision III SQL remains unchanged.

## Changes

- **Charts:** Recharts replaces the custom vertical attendance chart and giving chart. Flat bars use integer Y ticks, horizontal grids, date-only X labels, hover/keyboard tooltips and a 650ms entrance animation that respects reduced motion. Giving uses the existing six-month series, a smooth jade line/gradient area, aligned monthly ticks, exact PHP amounts in tooltips and compact PHP Y ticks. Permanent monthly values are removed. Giving plot height is 380px on desktop/tablet and 320px on phones; chart containers fill available width.
- **Metrics:** four responsive metric cards; icon backgrounds stretch through the inner card height (118px inside 152px desktop cards in the fixture), with centered 56px icons. Phone backgrounds measure 102px inside 136px cards with 52px icons.
- **Recent Members:** ten latest records retained. Status is a right-aligned sibling of name/avatar on desktop. Both member columns remain on phones; names wrap with smaller type and Active badges are hidden. Other statuses remain visible. Existing rounded rectangular avatars and member detail navigation are preserved.

## Dependencies

Added exact runtime dependencies `recharts@3.10.1` and `react-is@18.3.1`. The registry peer metadata accepts React/React DOM 18; react-is matches the installed React version. Only one charting library is installed. Existing horizontal report breakdowns retain their compact appearance and values/tooltips.

Reference: [Recharts installation](https://recharts.github.io/en-US/guide/installation/) and [Recharts accessibility documentation](https://github.com/recharts/recharts/blob/main/storybook/stories/API/Accessibility.mdx). The shared charts bundle is approximately 406 kB / 118 kB gzip, loaded through existing lazy dashboard/report routes.

## Visitor data and query (superseded)

The registration-based definition below supersedes this initial attendance-based implementation.

The public Attendance/check-in page is an unsaved preview. No persisted public visitor check-in table exists in the committed/generated schema. The implemented metric therefore counts **unique registered people currently marked visitor who have administrator-recorded present attendance this month**, not public intake submissions or a count of repeated visits. The card explicitly describes that meaning.

`apiAnalytics.dashboard()` calls the existing `church_dashboard` RPC unchanged, then enriches the frontend result with `monthlyVisitors`. The RPC's Manila date anchors the period; `manilaVisitorPeriod` normalizes the first day and today in Asia/Manila. No new RPC, table, migration, or generated schema declaration is needed.

`apiVisitorAnalytics` first verifies active administrator access, then reads:

```text
service_attendance
  select member_id,is_present,services!inner(service_date),members!inner(status)
  is_present = true
  members.status = visitor
  services.service_date >= first day of Manila month
  services.service_date <= today's Manila date
  order by id, pages of 500
```

Stable member IDs are deduplicated across every fetched page. Successful empty results yield zero; authorization/network/query failures reject rather than fabricate zero. The dashboard uses its existing error/retry state for a failed load.

**Data limitation:** attendance stores no historical member-status snapshot or public check-in timestamp. The calculation uses service date and current member status. Changing someone from visitor to active can change the count. A public check-in event metric would require separately scoped persistence work; none was introduced here.

## Modified files

- `src/ui/Charts.tsx`, `src/styles/admin.css`: chart implementation, obsolete vertical/3D styles removed, metric/member layout.
- `src/features/dashboard/ChurchDashboard.tsx`: new metric, date-only labels and right-aligned member status.
- `src/features/dashboard/data/monthlyVisitors.ts`, `src/services/apiVisitorAnalytics.ts`: period calculation, pagination and unique-visitor aggregation.
- `src/services/apiAnalytics.ts`, `src/features/reports/analyticsTypes.ts`: frontend enrichment; Revision III RPC contract unchanged.
- `package.json`, `package-lock.json`: chart dependencies.
- `src/ui/Charts.test.tsx`, `src/features/dashboard/data/monthlyVisitors.test.ts`, `src/services/apiVisitorAnalytics.test.ts`, `src/services/apiAnalytics.test.ts`, `src/features/reports/RevisionII.test.tsx`: tests and updated dashboard fixture.
- `docs/specifications/admin/revision-iv.spec.md`, `docs/DESIGN.md`: specification and current design decisions.
- `src/test/visual/RevisionIVFixture.tsx`, `docs/testing/revision-iv/fixture.html`, `scripts/verify-revision-iv-browser.mjs`: isolated browser verification with explicitly fictional records. Not imported by production routes or the production build entry.

## Verification

- Type checking and TypeScript/Vite production build passed.
- New tests cover Manila midnight/year transitions, inclusive month boundaries, exclusion of previous/future dates, absent/nonvisitor records, empty results, repeat visitors, pagination/deduplication, administrator checks, network failures and unchanged RPC giving data.
- Chart tests use the actual Recharts plots with supplied browser measurements. They cover flat bars, integer scale, empty state, zero-giving months, hidden permanent values, gradient, keyboard PHP tooltips and live reduced-motion changes.
- Dashboard tests preserve member-modal/navigation behavior and actual status/ten-member rendering.
- Final full suite: **251 tests across 56 files passed**, using `npm.cmd test -- --configLoader runner --maxWorkers=2` (41.82s). Default concurrency passed once (251/251), then hit an unrelated MemberWorkflow timeout during a subsequent run; the controlled run passed without changes to that workflow.
- Lint: unavailable; repository has no lint configuration/script. No lint pass is claimed.

### Actual local browser verification

Headless Microsoft Edge, local Vite fixture, production Supabase requests blocked. Screenshots at **1440, 1024, 768, 390 and 360px**, plus empty and tooltip states. Desktop and mobile screenshots were visually inspected. Machine-readable results: [browser-results.json](../testing/revision-iv/browser-results.json).

Checked in the real browser:

- No horizontal page overflow at any tested width.
- All six month tick X coordinates match the data-point X coordinates.
- Two member columns and ten records at every width; Active badges hidden at 390/360px.
- Desktop paired panels both 440px high. Stacked phone panels size independently for their contents.
- Giving height 380px desktop/tablet and 320px phone; enlarged icon-container proportions.
- Correct pointer and keyboard tooltip dates/PHP amounts; tooltip fits inside the 360px viewport.
- Bar height grows from near zero to 115px in the controlled fixture; reduced motion renders the final 115px immediately.
- No browser page errors.

Reproduce with temporary `playwright` tooling installed under `%TEMP%/irm-revision-iv-browser`, local Edge installed, Vite on port 5173, then `node scripts/verify-revision-iv-browser.mjs`. The script asserts geometry/interactions and saves screenshots/results; it never needs hosted credentials. `playwright` is not an application dependency.

**Remaining limits:** no connected staging or signed-in production session was exercised; no hosted changes were authorized by Revision IV. Browser checks use controlled fictional data and a dashboard content fixture rather than the authenticated sidebar shell. Other browser engines and the public check-in persistence workflow are not verified.

## Visitor definition correction

Per user clarification, Monthly Visitors now counts member-form registrations with current status visitor and added_on within the current Manila calendar month through today. It reads members(id,status,added_on), filters status=visitor and the inclusive date range, and paginates/deduplicates by member ID. Attendance and public check-in are not involved. The hint now reads Registered with visitor status this month. The current member status is used; no status history is inferred. No migration or hosted change was made.
