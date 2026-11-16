# Reproducible local browser tests

For the separate, real staging environment, use [P3-05 staging setup](../reports/P3_05_STAGING_SETUP.md). Its launcher is `npm run dev:staging`; the mocked E2E suite below continues to override Supabase and must not be repurposed as hosted acceptance.

[P3-06](../reports/P3_06_STAGING_ACCEPTANCE.md) records real staging evidence. `npm run test:staging:browser` uses `playwright.staging.config.ts` for anonymous/read-only checks and requires the ignored staging env file plus a free port 5173. Stop your own `dev:staging` process first; the runner deliberately refuses server reuse. It enters no passwords and is separate from the mocked suite and CI. Hosted write-drill scripts under `scripts/verify-staging-*.mjs` require explicit flags and fixture-state review; do not run them as ordinary regression tests or blindly retry them.

This is a mocked HTTP browser suite, not Supabase staging acceptance. It loads the real React app, router, guard, query cache, forms, Supabase client and repository adapter. Playwright intercepts only the outgoing HTTP boundary. All names, emails and session tokens are fictional. No real password, email delivery or administrator account is needed.

## Clean checkout

Use Node 24.x and npm. From the repository root:

```sh
npm ci
npm audit --audit-level=moderate
npx playwright install chromium
npm test -- --maxWorkers=2
npm run typecheck
npm run typecheck:runtime
npm run build
npm run test:e2e
```

On Linux install browser system dependencies with `npx playwright install --with-deps chromium`. On PowerShell systems that block npm.ps1, use `npm.cmd` and `npx.cmd`.

No `.env` or Supabase instance is required for E2E. The dedicated server overrides the Supabase URL and key with loopback fictional values even if local env files exist. Tests permit application requests to port 4178 and intercept mock Supabase requests at port 54329. All other HTTP traffic is aborted. Known Google Fonts requests are deliberately blocked; unexpected requests fail the test. Service workers are disabled so they cannot bypass interception.

Playwright starts and stops its own Vite server. Port 4178 must be free. `strictPort` and `reuseExistingServer: false` prevent silently testing an unrelated server. Do not start a separate dev server for these tests. The suite uses one worker, fresh browser contexts and fresh in-memory data per test, no retries and no arbitrary sleep calls.

## Running and debugging

```sh
npm run test:e2e -- e2e/users.spec.ts
npm run test:e2e -- --grep "invitation"
npm run test:e2e -- --headed
npm run test:e2e:ui
npm run test:e2e:report
npx playwright show-trace test-results/<failed-test>/trace.zip
```

Failures retain screenshots, traces and error context in ignored `test-results/` and an HTML report in ignored `playwright-report/`. These artifacts contain only fictional account data. Never point this harness at a real Supabase project or replace its session with real credentials. The CI workflow runs the same checks without secrets and uploads failure artifacts for seven days. Hosted CI execution remains unverified until pushed and run by the project team.

## Coverage and boundaries

`e2e/users.spec.ts` covers anonymous/inactive/unapproved access denial, ordinary administrator read access and disabled management controls, operator invitation validation, pending invitation display, resend/cancel confirmation and revision payloads, accepted-account activation, reason-required deactivation, provider failure/reconciliation/stale denial feedback, last-active-admin denial feedback, sidebar logout, identity switching, and delayed operation/list responses across sessions.

The HTTP fixtures use valid fictional UUIDs, validate outgoing commands with the real server parser, reject stale revisions, advance revisions after writes and model list filters/pages. Initial Auth storage is seeded once per tab. Logout tests check storage removal or a failed-logout access lock across reload; only explicit successful login removes that lock. Delayed response checks await the response body and browser render frames before checking the interface. The server/SQL remain mocked in browser tests; none of this proves actual database authorization.

`src/test/database/userManagement.test.ts` exercises local SQL, including acceptance during all three resend outcomes. `src/test/server/userManagementRuntime.test.ts` loads the real Deno entry with mocked fetch/configuration to verify transport wiring. `npm run typecheck:runtime` and CI check trusted runtime types. Provider delivery, full Auth acceptance, real SQL concurrency and gateway integration require separately approved disposable staging and remain pending.

Vitest includes only `src/**/*.test.{ts,tsx}`. Browser specs are separate under `e2e/`, and `npm run typecheck` checks both source and browser configuration. The old revision-IV visual probe now imports repository Playwright, but remains a historical manual fixture script with its own Edge/server assumptions, not part of this suite.

For changes, add an outcome-based spec, observe it fail against deliberately broken behavior, then restore the application and rerun. Use roles/labels and request synchronization. Do not add real credentials or weaken existing assertions.

Router compatibility and clean Linux verification are recorded in [P3-04](../reports/P3_04_ROUTER_AND_CLEAN_CI.md). The CI workflow uses read-only repository permissions and fails on moderate-or-higher npm advisories. A local Ubuntu source-copy run does not certify GitHub runner behavior or artifact uploads. Never copy local env/credential files into a clean verification copy.
