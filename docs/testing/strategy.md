# Frontend testing strategy

## Repository browser workflow (November 15, 2026)

Use [the local E2E guide](e2e.md) for clean-checkout commands, network isolation, fixtures, failure artifacts and staging boundaries. Playwright specs under `e2e/` exercise User Management through the actual app with fictional HTTP responses. They are separate from Vitest. See [P3-01 foundation report](../reports/P3_01_E2E_TESTING_FOUNDATION.md) for verification evidence and limitations. Historical counts below describe earlier milestones.

Use Vitest 5 with Vite 6.4.4 or newer in the 6.x range, React Testing Library, user-event, jest-dom, and jsdom. Tests live beside the component/feature they cover. Use MemoryRouter for navigation and controlled matchMedia responses for responsive state. No browser or Supabase calls belong in unit/component tests.

Workflow: specification, failing behavior test, smallest implementation, passing tests, refactor, TypeScript/build validation. Test accessible roles and observable outcomes rather than internal functions or snapshots. Shared component tests cover button variants/loading/disabled behavior, associated labels/errors, and empty states. Shell tests cover navigation and keyboard/disclosure behavior.

Later feature tests use stable fictional fixtures and repository boundaries to verify filters, empty/loading/errors, and aggregate consistency. Fixtures remain in memory and reset on reload. Dashboard/reports consume common records rather than invent totals independently.

Commands: npm test (single run), npm run test:watch, npm run typecheck. Production build remains npm run build. No ESLint configuration exists; adding lint is a separate tooling task, not a reported pass.

jsdom cannot prove responsive geometry, image cropping, overflow, or real assistive-technology behavior. Manually review all routes at 1440, 1280, 768, 390, 360px and short heights. Do not label these checks verified without running them.

## Executed shell milestone

Initial test-first run: 3 shell tests failed for absent collapse/drawer controls; 3 existing shared-primitive behavior tests passed. After implementation: 6/6 tests pass under Vitest 5.1.0; TypeScript and Vite 6.4.4 production build pass. Vitest 2 was initially selected for Vite 5 compatibility, then replaced after npm audit identified critical advisories. The existing React plugin supports Vite 6.4.4. Installation now reports 3 moderate advisories; do not interpret this as a clean dependency audit. Manual responsive geometry review is pending.

## Feature prototype verification

Six feature suites were written before implementation and initially failed because the new feature pages were absent. Dashboard period behavior was also observed failing before implementation. Tests now cover mock rendering, search/category/status filtering, detail views, session selection/no-data sessions, giving fund/date totals, report category aggregation, read-only settings, repository isolation, fixture integrity, and shared loading/error retry behavior. Source relocation preserves all six admin URLs and public routes. Manual responsive/overflow checks remain pending.

## Sprint 1 execution

Observed the new member workflow suite failing before the store/form implementation. Corrected a detected focus-restoration bug and readonly clone typing. 22 tests across 12 files pass, including member validation, add/edit/archive/restore/cancel, route remounts and derived dashboard reads. No browser geometry evidence is claimed.

## Database foundation tests

Five tests execute the migration and operator bootstrap template through PGlite (embedded PostgreSQL) using non-superuser anon/authenticated roles and minimal auth.uid/auth.jwt stubs. The suite verifies RLS, grants, constraints, audit atomicity and deactivation behavior. It does not verify Supabase Auth token authenticity, hosted Data API configuration, email delivery, or production deployment. Docker local runtime is unavailable. Total automated suite: 27 tests across 13 files at this milestone.

## Owner-requested password-only policy

Observed missing-guard/migration tests failing before implementation. Latest suite: 37 tests across 18 files pass. Added active/inactive/missing-session guard tests, password-login success/failure, and a PostgreSQL latest-policy test allowing an active aal1 account while denying deactivated access. TypeScript and production build pass. Hosted migration 20261110000200 was applied and catalog verification confirms the aal2 requirement is removed; the verified owner profile is active. Browser password entry and end-to-end login remain for the owner to verify.

## Connected Members verification

Repository and component tests were written and observed failing before the adapter/UI changes. The 44-test suite passes, including database row mapping, validation-before-request, create/update payloads, stale revision handling, no fixture fallback on read errors, pending-save controls, draft retention after failure, and acknowledged-save rendering. TypeScript and production build pass. A hosted anonymous GET to the Members REST endpoint returned 401 using only a publishable key; no hosted rows were inserted. Owner-browser authenticated CRUD/refresh and responsive checks remain pending.

## Member details and attendance sprint verification

New detail-route and attendance domain suites failed on missing implementations before coding. The suite now contains 51 passing tests across 22 files. Tests cover direct member URLs/edit/archive/not-found; session validation/create/open; member-match/visitor acceptance and duplicate/repeat rejection; correction reasons and historical snapshots; and UI session creation/visitor acceptance. No hosted writes or fixture uploads are used. Browser layout and authenticated end-to-end detail edits are pending.

## Query/form workflow migration

Component tests now import the shared test render helper, which creates an isolated QueryClient and toast outlet. Mutation feedback is tested through the visible outlet, not mocked away. The suite covers updating member list/detail caches and ensures late pre-logout saves/fetches cannot restore private cache entries. matchMedia is polyfilled for reduced-motion-aware toast rendering. Existing form-validation, focus, cancellation, server-error, and pending-save tests remain unchanged in behavior while their implementations use React Hook Form. Total: 54 passing tests across 24 files.
