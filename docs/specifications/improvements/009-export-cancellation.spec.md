# Spec 009: Stop obsolete export work

**Status:** Verified locally, uncommitted. No schema migration required.

**Beginner explanation:** An export downloads records in pages and turns them into a file. The final download is already blocked after sign-out, but the app still reads all remaining pages first. Checking permission between pages stops wasted requests and file generation after the export's session is no longer valid.

## Checklist

- [x] 009.1 Thread the existing allowed callback through export loading. Check before each request and after each response. Cancellation discards accumulated rows and returns no partial export.
- [x] 009.2 Skip CSV/PDF work when already cancelled while preserving the existing final pre-download guard. Ordinary errors still report failure without downloading partial data.
- [x] 009.3 Preserve successful full multi-page exports, headers, filters and exact row counts. Verify cancellation before loading, after a full page, after the last page, and failure on a later page with HTTP-boundary tests. Observe red before implementation.
- [x] 009.4 Verify real local SQL CSV exports on phone/desktop, sign-out during held CSV/PDF exports, no later-page requests/file generation/download, and honest later-page failure. Demonstrate the original implementation fails the cancellation check.
- [x] 009.5 Run appropriate regressions, both typechecks, build and independent read-only review. Leave uncommitted.

## Plan and design

1. Add apiExports HTTP tests with actual Supabase client and fictional fetch responses. Use hand-derived row counts and controlled pending responses. Add a utility cancellation check that would fail if PDF/font work starts.
2. Add an optional allowed callback to loadExport, defaulting to true for direct callers. Return undefined on cancellation. exportRecords passes its existing session-epoch predicate and exits without building a sheet when cancelled. exportSheet checks permission before expensive construction as well as before download.
3. Add browser scenarios using the existing real-SQL fixture and 1,204 fictional members. Intercept only export transport to hold a response or reject a later page. No new dependency or framework.
4. Confirm cancellation tests fail against the original paging behavior, restore the fix, run regressions and review.

The existing callback is sufficient. A separate export queue, new cancellation framework, or AbortController plumbing is unnecessary for stopping future pages. A request already in flight may finish; this spec stops subsequent work. Preserve authorization/RLS, privacy cache epochs, UI and full export contents. No SQL migration, credentials, hosted writes, commit or deployment.

## Evidence boundary

Tests use fictional Auth and real local SQL behind a narrow HTTP boundary. They do not certify the hosted gateway or actively abort an already-issued request. No schema deployment is required for this spec.

## Evidence

- Before implementation, five focused tests failed: cancellation before loading, held full/final-page responses, and skipped CSV/PDF construction. After the small guard changes, all ten tests in the HTTP/export utility files passed.
- All five focused real-SQL browser scenarios passed. Phone/desktop CSV downloads contain exactly 1,204 member rows plus the header across offsets 0, 500 and 1000. They retain expected first/later names and all columns.
- Held CSV and PDF exports finish their already-issued response after sign-out but request no later pages and produce no download or PDF-specific font fetch. Normal CSS font loading is tracked separately.
- A later-page denial surfaces the existing safe Members export error, fetches no third page, and downloads no partial CSV. No UI or error-copy change was needed.
- Mutation check: temporarily stopped forwarding allowed into loadExport. The browser observed offsets [0,500,1000] instead of [0] after sign-out and failed. The fix was restored before full regression.
- Independent read-only review found no actionable simplicity, correctness, privacy, cancellation or test-integrity findings. Already-running requests and PDF generation already in progress are not forcibly interrupted; final download permission remains checked.

## Final verification

- Full unit/database suite: 442 tests in 61 files passed with npm test -- --maxWorkers=1 --reporter=verbose (222.95 seconds).
- Full browser suite: 80 scenarios passed (2.7 minutes).
- Application/browser typecheck, trusted-runtime typecheck, production build and diff whitespace checks passed.
- No hosted writes, migration application, commit, push or deployment occurred. Spec 009 adds no migration; earlier specs still retain their separate pending hosted migrations.
