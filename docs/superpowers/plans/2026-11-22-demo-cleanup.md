# Demo Cleanup Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Retire obsolete screens and prevent production Members from importing fictional stores, without changing connected workflows.

**Architecture:** Keep the connected routes and repository injection. Make Supabase the Members default and require tests to supply the demo repository explicitly. Remove only dependency chains with no current route or retained consumer.

**Tech Stack:** React, TypeScript, Vite, Vitest, Playwright, Supabase.

**Spec:** First cleanup slice approved in the November 22 chat: conflicting guidance, obsolete demo implementations, and production Members isolation.

## Global Constraints

- Follow `docs/AGENTS.md`, `docs/feature-workflow.md`, and `docs/testing/e2e.md`.
- Preserve connected loading, empty, error, keyboard, confirmation, and cache privacy behavior.
- No new dependencies, database changes, hosted operations, commits, pushes, or deployment.
- Keep retained fixtures and historical delivery evidence. Do not rewrite old reports to imply new verification.
- Execute in the existing clean `dev` checkout so the changes remain directly reviewable here.

## Review Focus

- Members without an explicit source must use connected behavior.
- Demo tests must inject their repository, with no production import of that repository.
- Shared `loaderKey` callers must survive removal of the demo query hook.
- Removed screens must have no current route or retained source consumers.
- Loading, failed reads, retained drafts, details, and keyboard focus must remain covered.

### Task 1: Isolate production Members

**Files:** `src/features/members/MembersPage.tsx`, member test files, `src/test/fixtures/membersRepository.ts`, `src/features/members/data/members.repository.ts`.

**Interfaces:** Preserve `MemberRepository` injection and the explicit demo source for retained interaction tests. Default source is `supabase`; default repository is `supabaseMembersRepository`.

- [x] Add a regression asserting that injected Members defaults to the connected table and controls. Observe it fail against the demo default.
- [x] Move the demo repository composition into test fixtures. Update demo tests to inject it explicitly, and replace internal module mocks for pending/error states with injected repositories.
- [x] Default production Members to Supabase and remove imports of demo repositories/stores.
- [x] Run the member tests. Confirm loading, errors, draft retention, profiles, and keyboard actions still pass.

### Task 2: Retire unreachable implementations and correct guidance

**Files:** obsolete demo dashboard/reports/giving/attendance pages and their exclusive helpers/tests; unused membership dashboard/reports; `src/hooks/useDemoQuery.ts`; current `loaderKey` consumers; `README.md`; `docs/e2e-testing.md`; `docs/testing/e2e.md`.

**Interfaces:** Keep `loaderKey(object): number` in a shared utility. Preserve connected services, current tests, migrations, and historical reports.

- [x] Trace every deletion candidate's imports. Remove only entire obsolete chains, including their own tests.
- [x] Retain member test fixtures and update any remaining test imports.
- [x] Remove the unused demo query adapter while preserving and relocating shared query identity.
- [x] Replace the unrelated E2E instructions with a short pointer to the authoritative church guide. Correct README's current feature and fixture descriptions.
- [x] Run typechecks and build. Inspect production chunks for demo store imports or fictional records.

### Task 3: Verify and review

**Files:** existing component/database/browser suites and this plan's verification record.

**Interfaces:** Use the real application with fictional HTTP boundaries for browser regression, as prescribed by the church E2E guide.

- [x] Run the full Vitest suite, both application/browser and trusted runtime typechecks, production build, and local Playwright suite.
- [x] Perform a temporary Members regression mutation, observe the relevant browser scenario fail, restore the source, and rerun it successfully.
- [x] Review the final diff for complexity, correctness, deleted consumers, and unchanged authorization boundaries.
- [x] Record exact results, limitations, and removal counts. Leave edits uncommitted for review.

## Execution record

- Baseline: clean `dev` at `e6a8cd1`. Connected Members baseline: 2/2 tests passed using a PTY. Earlier stalled piped runs are not treated as test results.
- Ruling: implement this approved slice directly in the current checkout and leave it uncommitted. The accepted scope is already concrete; no additional planning approval is needed.

### Completed verification

- Task 1: complete. New connected-default regression failed with the original implicit demo default, then passed after the change. All 26 member tests passed. Retained demo interaction tests explicitly inject their repository.
- Task 2: complete. Removed unreachable demo and superseded membership overview screens, exclusive stores/helpers/types/tests, and the unused RecordsPanel placeholder. Moved the retained member store and records to test fixtures. Shared loaderKey behavior is unchanged.
- Ruling: import tracing found demo resets in AdminGuard and SidebarAccount in addition to MembersPage. Removed those fixture-only resets to meet production isolation. Existing clearPrivateCache, logout status, access checks, and sequencing remain intact. Scope cost: two small auth-adjacent deletions require privacy regression coverage and security review.
- TypeScript: `npm.cmd run typecheck` passed, including browser specs. `npm.cmd run typecheck:runtime` passed.
- Full component/service/server/database suite: `npm.cmd test -- --maxWorkers=2` passed 418 tests across 63 files. Removed tests exclusively covered retired implementations; retained connected-feature coverage was not weakened.
- Production: `npm.cmd run build` passed. Entry-point import tracing found 119 reachable source modules, zero imports from test/mocks, and zero demo stores. Built JavaScript contains no DEMO-M01 or Demo Ana Santos records and no members.store chunk. The former store chunk was approximately 2.04 kB uncompressed. This is bundle hygiene, not a measured page-latency improvement.
- Browser mutation: temporarily forced Members connected=false. `npm.cmd run test:e2e -- e2e/admin-performance.spec.ts` failed at the connected Members table assertion. Restored the source immediately. The subsequent full suite passed the same scenario.
- Full browser suite: `npm.cmd run test:e2e` passed 45 scenarios in 58.6 seconds using fictional HTTP fixtures. The performance scenario now also asserts connected Members controls and no test/mock/store module requests.
- Environment: sandboxed Playwright stalled at server startup. A separate local retry initially encountered port 4178 occupied by the earlier attempt; that attempt was stopped. The focused and full browser runs completed successfully with approved execution outside the sandbox. No fixture or server-isolation restrictions were relaxed.
- Review: independent read-only reviewer found no actionable issues across the working diff and new files. A separate security pass confirmed that only demo resets were removed from auth-adjacent code; protected cache clearing, access checks, and logout safeguards are unchanged and browser identity/logout scenarios pass. Hosted authorization/provider delivery were not exercised.
- Final diff: approximately 2,800 net lines removed, including documentation and plan additions. `git diff --check` passed. No dependencies, migrations, hosted records, commits, pushes, or deployments were changed.
- Integration: keep the current dev checkout and edits uncommitted for user review. No deferred review findings.
