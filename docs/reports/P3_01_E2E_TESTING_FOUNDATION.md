# P3-01 — Reproducible E2E Testing Foundation

Follow-up: [P3-03 PM-review corrections](P3_03_LOCAL_REVIEW_CORRECTIONS.md) tightens fixture contracts/session assertions and adds failed-logout/stale-revision coverage and runtime CI validation. Counts and mutation evidence below are the original milestone, not the corrected suite's current totals.

Date: November 15, 2026 (Asia/Manila).

**Local foundation implemented. UM-01 is locally implemented, pending PM review and isolated staging acceptance. Production remains HOLD.** No hosted verification or production readiness is claimed.

## Existing setup and problems

Vitest 5.1.0 runs adjacent component/repository tests and embedded PGlite database tests under `src/`. User Management already has UI, adapter, trusted-handler and SQL enforcement coverage, including cache epochs and lifecycle constraints. Vitest includes only `src/**/*.test.{ts,tsx}`. No permanent Playwright dependency, configuration or CI workflow existed. The revision-IV visual probe imported Playwright from a temporary Windows directory, assumed an existing dev server and used an installed Edge channel. It was not a clean-checkout workflow.

Root `AGENTS.md` was absent. Followed `docs/AGENTS.md` and the supplied workflow documents. Their referenced Superpowers/Ponytail skills were unavailable locally. The supplied `docs/e2e-testing.md` concerns another project's Clio/Convex live environment; its isolation principle was retained, but none of those remote setup commands applies to this repository. The user's explicit fictional-data requirement takes precedence over the generic captured-real-payload rule.

## Architecture and files

| File | Purpose |
| --- | --- |
| `playwright.config.ts` | Single-worker Chromium suite, owned web server, no server reuse/retries, failure screenshots/traces and HTML report. |
| `scripts/e2e-server.mjs` | Programmatic Vite startup on loopback port 4178, strict port, fixed fictional Supabase configuration, signal cleanup. |
| `e2e/fixtures.ts` | Per-test fictional sessions/data and stateful HTTP responses; external requests aborted and unexpected requests fail. |
| `e2e/users.spec.ts` | Independent User Management browser workflows using roles/labels and request/event synchronization. |
| `e2e/tsconfig.json` | Typecheck browser specs and Playwright configuration separately from application compilation. |
| `.github/workflows/test.yml` | Node 24 Linux CI definition for unit/integration, typecheck, build and browser checks; failure artifacts retained seven days. Hosted execution pending. |
| `package.json`, `package-lock.json` | Exact browser-runner dependency, E2E commands, extended typecheck. |
| `.gitignore` | Ignore reports and browser artifacts. |
| `scripts/verify-revision-iv-browser.mjs` | Replace temporary-folder import with repository Playwright; historical probe remains outside this suite. |
| `README.md`, `docs/testing/strategy.md`, `docs/testing/e2e.md` | Reproduction entry points, boundaries and debugging commands. |
| `docs/PROJECT.md`, roadmap/audit and UM-01 reports | Update local status while preserving staging/production gates. |

Real application routing, access guard, cache, forms, Supabase SDK and adapter execute in Chromium. Only network endpoints are mocked. Every test receives fresh context/data. No fixture server or listening Supabase process is needed. Fixed inline Vite definitions override developer env files. The browser allows the app origin, intercepts fictional Supabase at `127.0.0.1:54329`, blocks known Google Fonts, and aborts/fails on any other request. Service workers are blocked.

## Dependencies and reproduction

Node 24.x, npm, existing Vite 6.4.5/TypeScript 5.6.3/Vitest 5.1.0, and newly pinned `@playwright/test` **1.65.1** with matching Playwright/Chromium dependencies. The existing repository dependency graph had no Playwright runner, so adding it was necessary. Chromium download reported revision v1255, Chrome for Testing 159.0.8154.6. No global or temporary-path package is required.

From a clean checkout, run:

```sh
npm ci
npx playwright install chromium
npm test -- --maxWorkers=2
npm run typecheck
npm run build
npm run test:e2e
```

Linux hosts may need `npx playwright install --with-deps chromium`. PowerShell execution-policy restrictions can be avoided with `npm.cmd`/`npx.cmd`. No env file, real login or email is required. Port 4178 must be free. Playwright owns startup and cleanup; an occupied port fails instead of reusing another process. See [full guide](../testing/e2e.md) for headed/UI mode, filtered runs and trace inspection.

## Scenarios and limits

The 16 browser scenarios cover anonymous/inactive/unapproved denial; ordinary active administrator read access with management disabled; operator invitation validation/submission and pending row; resend and cancellation confirmation/revision payload; accepted account remaining inactive until activation; reason-required deactivation; failed, reconciliation and stale/denied feedback without false success; last-active-admin denial feedback; sidebar logout; late command after cross-tab logout; account switching; and late list completion after identity switch.

All browser tests use fictional HTTP responses. Last-admin/stale failures test how the UI handles a server denial, not whether a mock can enforce SQL rules. Existing PGlite and handler tests separately verify local enforcement. Full Supabase Auth invitation acceptance, actual provider integration, hosted grants/RLS, concurrency and email behavior remain staging acceptance work. No staging tests or remote credentials are configured. Desktop Chromium only; mobile geometry, other engines and real accessibility tooling remain outside this foundation.

## Verification evidence

- `npm test -- --maxWorkers=2`: **66 files, 338 tests passed**, 94.76 seconds.
- `npm run typecheck`: passed for source, browser specs and Playwright configuration.
- `npm run build`: passed, Vite 6.4.5, 2,422 modules, 10.20 seconds.
- `npm run test:e2e`: **16 passed**, 14.5 seconds in the final run.
- `git diff --check`: passed. After browser shutdown, a fresh loopback bind verified port 4178 was free.
- Mutation check: temporarily returned `null` from the actual Users page. **13 browser tests failed, 3 guard scenarios passed**, as expected. Temporarily bypassed the actual AdminGuard. **All 3 denial scenarios failed**. Both files were restored byte-for-byte by `finally`; the full unmutated browser suite then passed. This demonstrates every new scenario was observed red against deliberately broken app behavior. Broad suppression mutations do not establish that every individual assertion detects every possible defect.
- Initial browser run failed due to the deliberate external-network assertion identifying Google Fonts, plus an attempted background logout blocked by the busy modal. The harness now explicitly blocks known font hosts and uses the real Supabase cross-tab auth channel for logout during an in-flight command. Assertions were preserved.
- Initial restricted Vitest/build attempts could not load configuration due to sandbox filesystem access; reruns with approved local access passed. No application defect was inferred from these environment failures.
- Dependency installation reported **2 moderate vulnerabilities**. No force upgrades or broad dependency remediation was performed. Full advisory triage and coverage baseline from the broader P3-01 audit item remain pending.

The CI definition has not been pushed/run. A separate untouched checkout was not created because existing work must be preserved; reproduction was verified through the repository-owned local commands, pinned runner and browser install. No staging verification, deployment, remote migration, real invitation/account mutation or MFA change occurred. Nothing was staged or committed.

## Recommended next task

PM review of the local UM-01 implementation and this foundation, followed by separately authorized disposable Supabase staging configuration/acceptance. Verify hosted migration/Edge contracts, provider failure reconciliation, accepted-but-inactive Auth flow and transactional protection there. Broader P3-01 CI execution, coverage baseline and dependency triage remain open. Stop here pending PM review.
