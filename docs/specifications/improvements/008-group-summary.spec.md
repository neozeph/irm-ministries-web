# Spec 008: Bounded membership group summaries

**Status:** Verified locally, uncommitted. Hosted migration pending.

**Beginner explanation:** Groups currently downloads every member, then counts them and shows a few avatars. A database summary returns exact totals and at most four avatar records for each of the five groups. This keeps the download small as the directory grows.

## Checklist

- [x] 008.1 Add an authorized read-only member_group_summary RPC with all five approved groups, exact total/active counts and at most four deterministic name/id-ordered avatar samples per group. Include empty groups and all membership statuses in totals. Return no contacts, addresses or dates.
- [x] 008.2 Replace the Groups full-directory read with one summary query. Preserve layout, counts, responsive avatars, empty/loading/error/retry states and group-filtered member links.
- [x] 008.3 Invalidate group summaries after confirmed member create/edit/status/delete changes. Preserve logout cache protections and suppress late responses.
- [x] 008.4 Prove real SQL, HTTP, phone/desktop browser results and bounded payload for a directory beyond 1,000 members. Observe failures before implementation and a deliberately broken summary fail the browser assertion.
- [x] 008.5 Verify relevant regressions, typechecks, build, independent read-only review and record final evidence. Leave uncommitted with hosted migration pending.

## Plan and design

1. Add SQL and HTTP tests to existing readPerformance and apiReadPages files, run red. Seed a large directory without real data. SQL must enforce the same active-admin guard and explicit grants as other summary RPCs.
2. Add migration 018, typed group summary DTO and small API loader. Bind Groups to useQuery with an isolated loader key beneath a member-groups prefix. Inject the summary loader for component tests, replacing full-directory fixture injection. No optional production fallback or dual counting path.
3. Reuse existing UI primitives and MemberAvatar. Narrow its member prop to the three fields it actually uses. Add member-groups invalidation in the shared confirmed-save/status path and confirmed deletion path.
4. Extend the local real-SQL browser fixture minimally. Verify counts, empty groups, avatars, links, failure retry, member-edit invalidation and logout/late-result protection. Count data requests and bytes. Run a deliberate wrong count, restore it, then verify full suites and review.

This uses a dedicated summary rather than adding optional group methods to every MemberRepository implementation. Counting an entire downloaded directory retains the current scaling issue. The existing list API stays available for actual directory/export consumers. No dependency, new group CRUD, UI redesign, credentials, hosted writes, commit or deployment.

## Deployment boundary

Migration 018 remains unapplied to hosted environments. The application and pending migrations need coordinated deployment and regenerated hosted types. Embedded PostgreSQL and fictional browser Auth do not certify hosted gateway behavior or database timing.

## Evidence

- New SQL and HTTP tests failed before the function/loader existed, then passed after implementation. SQL checks preserve all five groups, exact counts beyond 1,000 rows, all-status totals, empty groups, tied-name ID ordering and three-field avatar samples. Anonymous/inactive/unapproved callers are denied.
- Five focused browser scenarios passed at 390 px and 1440 px. A real 1,204-member directory returns a single summary response below 2,000 bytes. The phone shows two avatars and desktop four. Existing group links lead to filtered Members. Full-directory contact/address/date downloads are absent.
- Cached group summaries refresh after confirmed creation, reassignment, archive, restore and deletion. Empty summaries, failed-read retry and a held response after logout are covered.
- Deliberately omitted both group-cache invalidations: all three save/status/delete tests failed with stale zero. Restored both lines. Deliberately counted only active members in the total: the browser received 1 rather than 1204 and failed. Restored the correct SQL before full regression.
- The shared avatar only needs ID, name and category. Its type now accepts those fields, and the dashboard no longer constructs unused status/date fields solely for the avatar. Its separate displayed status/date remain unchanged.
- Independent read-only review found no blocking correctness, security, privacy, simplicity or cache concerns. The loader rejects incomplete groups and impossible counts rather than displaying false zero totals.

## Final verification

- Full unit/database suite: 435 tests in 60 files passed with npm test -- --maxWorkers=1 --reporter=verbose (225.09 seconds).
- Full browser suite: 75 scenarios passed (2.6 minutes). Phone/desktop group screenshots were inspected; existing layout and responsive avatar presentation are retained.
- Application/browser typecheck, trusted-runtime typecheck, production build and diff whitespace checks passed.
- No hosted writes, migration application, commit, push or deployment occurred. Pending migration 018 must accompany the application change. These results prove bounded browser traffic, not hosted execution-time improvements.
