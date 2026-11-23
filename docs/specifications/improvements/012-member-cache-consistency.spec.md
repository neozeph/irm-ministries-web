# Spec 012: Refresh dependent views after member changes

**Status:** Verified locally, uncommitted. No new migration required.

**Beginner explanation:** A cache is a saved query result. A database change can succeed while another screen still displays its old saved result. Archiving/restoring currently misses dashboard/report invalidation; deletion also misses those summaries and the Giving member selector. The shared mutation hooks should mark all affected results outdated only after a confirmed change.

## Checklist

- [x] 012.1 Move analytics invalidation into the existing shared confirmed-save/status path. Keep create/edit behavior while making archive/restore refresh dashboard and report queries.
- [x] 012.2 On confirmed deletion invalidate dashboard/report queries and Giving options, alongside existing member pages, group summaries and attendance. Preserve SQL deletion restrictions and safe failures.
- [x] 012.3 Prove cache refresh for save/status/delete with active cached queries and real-SQL browser flows. Verify archive/restore active totals, deletion member/new-member totals and removal from an already-cached Giving selector at phone/desktop sizes. Observe red before fixing.
- [x] 012.4 Preserve epoch guards: late success after logout must not repopulate private caches or cause stale feedback. Keep write permissions, revision checks, failure handling and member forms unchanged.
- [x] 012.5 Run targeted/full regressions, both typechecks, build, independent review and update evidence. Leave uncommitted with no new migration.

## Plan and design

1. Add queryWorkflow tests with non-expiring active dashboard/report/selector caches. Trigger real mutation hooks through injected repository boundaries and assert the reloaded versions. Add real-SQL browser scenarios that prime dashboard, Reports and Giving before a confirmed member deletion, plus archive/restore checks. Run red.
2. Put the existing analytics invalidation in remember(), already shared by confirmed save/status. Remove its duplicate from save.onSuccess. Add analytics and Giving-options invalidation after confirmed deletion. Reuse current query prefixes; no new hook/framework or blanket cache clearing.
3. Preserve epoch checks before any cache writes/invalidation. Add late status/delete success checks after clearing the private session cache.
4. Verify targeted cases, full suites, typechecks/build and read-only review. No UI redesign, SQL changes, new permissions, credentials, hosted writes, commit or deployment.

Deletion is tested on an unlinked fictional member. Existing database foreign keys deliberately prevent deleting members referenced by receipts/attendance; this spec does not relax that policy. Giving receipt totals are not changed by deleting an unlinked member, so only its member selector needs a new invalidation.

## Evidence boundary

No migration is needed. Earlier pending migrations remain separate. Browser Auth is fictional and SQL runs locally; hosted gateway/provider behavior is not certified.

## Evidence

- Before the fix, status/delete cache tests failed because dashboard/report versions stayed at zero. Desktop browser tests independently reproduced an archived SQL row while the dashboard still showed 1 Active, and no refreshed Giving-options request after deletion.
- Moved the existing analytics invalidation into remember(), shared by confirmed save/status, avoiding duplicate save invalidations. Confirmed deletion now also marks analytics and Giving selectors stale. Existing member/group/attendance invalidations and epoch guards remain.
- All ten focused query/mutation tests passed, including active non-expiring dashboard/report/selector caches and late status/delete success after clearing the private cache. No late private data or success toast reappears.
- Four real-SQL browser scenarios passed at 390 px and 1440 px. Archive/restore changes active totals without a reload. Deletion of an unlinked member refreshes an already-cached giver selector, total membership and the selected report period's New Members value.
- Independent read-only review found no actionable correctness, duplication/performance, privacy or test-integrity issues. Failures still do not invalidate caches; authorization/revisions and linked-member deletion restrictions are unchanged.

## Final verification

- Full unit/database suite: 449 tests in 61 files passed with npm test -- --maxWorkers=1 --reporter=verbose (231.63 seconds).
- Full browser suite: 88 scenarios passed (3.1 minutes).
- Application/browser typecheck, trusted-runtime typecheck, production build and diff whitespace checks passed.
- No hosted writes, schema changes, commit, push or deployment occurred. Earlier specs' pending hosted migrations remain separate.
