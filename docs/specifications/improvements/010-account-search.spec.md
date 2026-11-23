# Spec 010: Debounce administrator account search

**Status:** Verified locally, uncommitted. No schema migration required.

**Beginner explanation:** Debouncing waits briefly for typing to pause before requesting results. User Management currently sends a request for every character. A 250 ms delay matches existing directory searches and avoids intermediate requests while the text field still updates immediately.

## Checklist

- [x] 010.1 Commit the search query only after 250 ms without another input change. Keep focus and immediate text updates. Clear pending timers on a new edit/unmount.
- [x] 010.2 Reset the requested page atomically with the committed search. Typing on page two must not cause an intermediate request for page one with the old term. Status filtering stays immediate and preserves the committed search.
- [x] 010.3 Preserve empty/error/loading states, read-only administrator restrictions, operator controls and account-command behavior. Do not change API/SQL authorization, commands or payload format.
- [x] 010.4 Prove request reduction at phone/desktop sizes, pagination/status behavior, protection from delayed old results, and cancellation on logout before the debounce fires. Observe the original implementation fail the request-count assertion.
- [x] 010.5 Verify component/browser regressions, both typechecks, build and independent review. Keep uncommitted, no migration.

## Plan and design

1. Add a component test to UsersPage.test.tsx and browser scenarios at the fictional HTTP boundary. Capture actual list_admin_accounts requests, with literal expected terms/pages, never a stub between input and query. Run red before editing product code.
2. Add a separate committed query-search state and a cleaned-up 250 ms timer in UsersPage, reusing the existing useEffect pattern. In the timer callback update query term and page together (React 18 batches those state updates). Stop resetting the page on raw keystrokes. Status changes still reset page immediately. Avoid a new custom hook/dependency or changing unrelated searches.
3. Verify ordinary admin controls stay disabled, fast typing produces one final search request, a page-two search makes no old-term page-one request, input focus remains, a delayed old response cannot overwrite new results, and logout cancels the pending timer.
4. Run focused/full regressions, inspect results, request read-only review and record evidence. No UI redesign, new controls, auth policy changes, credentials, hosted writes, commit or deployment.

## Evidence boundary

This changes request scheduling only. Fictional browser Auth/HTTP does not certify hosted authorization or provider delivery. Existing SQL/runtime tests remain. No schema migration is needed; earlier pending migrations remain separate.

## Evidence

- Before implementation, the new component request-count test failed: typing Alex on page two requested A, Al, Ale and Alex. The new desktop browser request-count scenario also failed against the original per-keystroke implementation.
- After implementation, all 12 UsersPage component tests and four new browser scenarios passed. Fast typing keeps the literal input and focus while committing one final query. Page two transitions directly to page one with the new term; there is no old-term page-one request.
- Status filters still apply immediately with the committed search. Clearing the field commits an empty term after the same delay. Ordinary administrator controls stay disabled and no management commands are emitted by the search scenarios.
- A held earlier search response cannot replace later results. A paused-clock browser check signs out before the pending timer fires, advances time, and observes no extra account request. The component unmount test verifies timer cleanup too.
- Independent read-only review found no actionable scheduling, pagination, cancellation, cache, security or test-integrity findings. React 18 createRoot provides automatic batching for the committed search/page update.

## Final verification

- Full unit/database suite: 444 tests in 61 files passed with npm test -- --maxWorkers=1 --reporter=verbose (224.38 seconds).
- Full browser suite: 84 scenarios passed (2.8 minutes).
- Application/browser typecheck, trusted-runtime typecheck, production build and diff whitespace checks passed.
- No hosted writes, schema changes, commit, push or deployment occurred. Earlier specs' pending hosted migrations remain separate. These checks verify request reduction during fast typing, not database latency or hosted authorization.
