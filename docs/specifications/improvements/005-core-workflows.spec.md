# Spec 005: Core workflow E2E coverage

**Status:** Verified locally, uncommitted. Hosted integration remains separate.

**Beginner explanation:** An end-to-end (E2E) test uses the application like a person: it fills forms, clicks buttons, reloads pages, and checks results. These scenarios use an empty temporary PostgreSQL database. A record must actually be saved before another page or an export can read it. Test data disappears when the scenario ends.

## Acceptance checklist

- [x] 005.1 At 390 px and 1440 px, create and edit a fictional member, reload to verify persistence, archive/restore through the profile, and check deletion cancellation/confirmation. Invalid input must not create a row.
- [x] 005.2 At both sizes, create services, reject a duplicate date/time, mark/unmark attendance, reload to verify confirmed values, and prove that a second service remains independent.
- [x] 005.3 At both sizes, create/edit/delete Giving receipts, reconcile hand-derived decimal totals with Reports, and check exact CSV contents from saved records plus PDF download filename/format. PDF content/layout are outside this spec.
- [x] 005.4 At both sizes, simulate a concurrent member edit in the temporary database. The stale browser save must preserve the draft without overwriting the newer record or silently retrying.
- [x] 005.5 Revoke approval while a Giving form is open. Real local SQL must deny the save, retain the draft, and deny the private workspace after reload.
- [x] 005.6 Deliberately break production member saving, service creation, and receipt amounts, observe the relevant browser scenarios fail, restore the source, and rerun the suite. Record what each mutation proves.
- [x] 005.7 Pass full tests, E2E, typechecks, build, and independent test-integrity review. Preserve existing external-request blocking and prior specs. Leave edits uncommitted.

## Implementation plan

**Files:** `e2e/business-fixture.ts`, `e2e/core-workflows.spec.ts`, this spec/index, and `docs/testing/e2e.md`. Product source changes are limited to fixes reproduced by a failing scenario; none are planned initially.

1. Reuse the existing fictional Auth/browser fixture. Add a narrow HTTP adapter for the exact member/service/attendance requests and allowlisted RPCs used by these scenarios. Execute the repository's real migrations, SQL constraints, authorization checks, reports, exports, and audit triggers in embedded PGlite. Bind SQL parameters; never reproduce financial calculations in the fixture.
2. Add the eight mobile/desktop workflow scenarios and one revoked-access scenario. Set the browser calendar to November 2020, using past service dates and literal expected totals so tests remain repeatable. Let PostgreSQL assign real record IDs and revisions.
3. Run focused scenarios, correct harness transport mismatches, and fix only demonstrated application defects. Perform the three deliberate source mutations with immediate restoration.
4. Run the full verification commands, request read-only review, and update the numbered checklist/evidence.

## Constraints and review focus

- No new dependencies, real credentials, hosted writes, external email, schema changes, commits, pushes, or deployment.
- The browser loads the real React application, router, guard, forms, query cache, Supabase client, and services. Only the Supabase HTTP boundary is adapted to the local database.
- PostgreSQL handles persistence, revision checks, amounts, aggregates, and exports. Expected totals in tests are literals derived by hand, not outputs of production calculation helpers.
- Validate request shape and return PostgREST-compatible singular/array responses. Reject unsupported endpoints and fields rather than inventing successful replies.
- Preserve fresh state per scenario, close the database, and retain existing fixture teardown checks for unexpected external requests.
- Review stale revisions, malformed values, successful writes that do not survive reload, duplicate submissions, receipts/summary discrepancies, export contents, and revoked access.

## Evidence boundaries

These checks provide browser-to-real-local-SQL coverage. They do not certify the hosted PostgREST gateway, Supabase Auth token verification, provider delivery, deployment configuration, or production behavior. Existing account-security and performance scenarios remain. Specs 002–003 still need their separate hosted migrations and acceptance.

## Implementation evidence

- Nine new scenarios use the real application and repository SQL with fictional Auth and fresh temporary databases. Four workflows run at 390 px and 1440 px. A separate scenario proves revoked SQL access and the reload guard.
- Fixed a reproduced mobile defect: actionless success notifications intercepted Export menu clicks. The shared Toaster lets clicks pass through while preserving accessible messages. Giving failed before the fix and passed afterward.
- Mobile menu tests wait for scrolling to finish before opening, preserving the existing close-on-scroll behavior.
- Independent source mutations failed as expected: a forced member name failed the saved-name assertion; service time 09:00 failed the expected 08:00 link; adding PHP 1 to each receipt produced 152.30 instead of 150.30. All mutations were restored.
- Review corrections enforce exact table projections, allowed query parameters, returning mutations, and attendance merge preferences. PDF coverage is explicitly limited to filename/format. No dependency was added.
- Independent read-only review covered simplicity, correctness, SQL construction, role isolation, and network blocking. No blocking findings remain.

Final verification: 420 tests across 62 files passed using npm test -- --maxWorkers=1 --reporter=verbose (214.58 seconds). All 64 browser scenarios passed (2.9 minutes), including nine new workflows. Application/browser typecheck, trusted-runtime typecheck, production build, and diff whitespace check passed. Concurrent unit worker startup stalled in this session, so the complete suite was verified serially without changing project configuration. Existing public-image fetchPriority warning remains.
