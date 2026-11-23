# Spec 011: Remove obsolete attendance full-download paths

**Status:** Verified locally, uncommitted. No new migration required.

**Beginner explanation:** Earlier specs made Attendance load one page at a time. The app still ships an alternative that downloads entire service/attendance lists and counts them in JavaScript. Removing that unused route makes the code easier to maintain and prevents accidentally returning to full downloads. Tests should exercise the same paged path as the connected app.

## Checklist

- [x] 011.1 Confirm every caller, then remove unused listServices/listAttendance methods, their allRows helper and legacy useServices hook. Keep direct service lookup, creation, roster pages, confirmed attendance saves and authorization checks.
- [x] 011.2 Make page required in AttendanceRepository. Simplify AttendancePage to one server-page query and remove its whole-member-directory fallback and client filtering/counting/pagination. Preserve existing controls, empty/loading/error/retry states, totals and keyboard links.
- [x] 011.3 Update attendance component fixtures to required page/roster methods. Replace tests of removed internals with existing SQL/HTTP and functional page/save coverage. Remove dead cache-array updates for the retired unpaged query while preserving page invalidation and private-cache epochs.
- [x] 011.4 Run targeted component/HTTP/browser regressions. Deliberately omit service-page invalidation and verify confirmed creation no longer appears, then restore the source. Keep the full-service CSV/PDF export path unchanged.
- [x] 011.5 Complete typechecks, build, full regressions, independent review and evidence. Leave all earlier edits intact and uncommitted.

## Plan and design

1. Inventory all callers and adapt ServiceAttendance component test fixtures to the real page contract (sorting, range, clamped pages, total/memberTotal and presence counts). Run baseline functional tests before removing product code.
2. Make page mandatory, remove list methods/helper and unpaged hook. Keep attendanceKeys/useCreateService in the existing file to avoid renaming churn. Creation stores the confirmed service detail and invalidates the service-page prefix, without writing an obsolete list array.
3. Simplify AttendancePage to paged data, one retry and one pagination control. Remove memberRepository injection used only by the retired fallback. Keep visual structure and date controls unchanged.
4. Verify focused scenarios and a source-mutation check, then full suites/review. No dependency, schema change, SQL function removal, UI redesign, hosted writes, credentials, commit or deployment.

Retaining optional dual implementations creates needless branching and lets tests cover a path the connected app does not use. The required page contract is the chosen approach. This is code cleanup; current connected requests are already bounded, so no new runtime speedup is claimed. Existing SQL and export functions remain available.

## Evidence boundary

No new migration is needed. Prior specs still have pending hosted migrations. Local tests do not certify hosted gateway integration.

## Evidence

- Caller inventory found listAttendance only in legacy adapter tests, and listServices only in those tests plus the optional UI fallback. No source/e2e callers remain after cleanup. SQL functions and exports were not removed.
- The ten attendance component scenarios passed with their new page fixture before source removal. After removal, 27 targeted component/service/HTTP tests passed. The adapter tests now exercise server-page mapping, direct single-service lookup, invalid identifiers, denied access and confirmed save errors.
- Deliberately omitted service-page invalidation after creation. The functional scenario failed because the expected new-service link never appeared. The correct invalidation was restored before subsequent verification.
- All 16 targeted browser scenarios passed, covering bounded roster requests, date pages, retry, duplicate services, confirmed attendance persistence, full CSV/PDF exports, logout privacy and core member/Giving workflows at phone/desktop sizes.
- Independent read-only review confirmed caller cleanup and preserved UI, page totals, cache-epoch protection, direct service/write authorization and exports. No actionable findings.
- This removes an obsolete implementation and test-only fallback. Current connected-page request bounds already came from prior specs; no new database execution-time improvement is claimed.

## Final verification

- Full unit/database suite: 444 tests in 61 files passed with npm test -- --maxWorkers=1 --reporter=verbose (377.01 seconds).
- Full browser suite: 84 scenarios passed (4.7 minutes).
- Application/browser typecheck, trusted-runtime typecheck, production build and diff whitespace checks passed.
- No hosted writes, schema changes, commit, push or deployment occurred. Earlier specs' pending hosted migrations remain separate.
