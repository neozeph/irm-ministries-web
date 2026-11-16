# P3-04 — Router Remediation and Clean Local CI Verification

November 15, 2026 (Asia/Manila). Follows the authorized next task in [P3-03](P3_03_LOCAL_REVIEW_CORRECTIONS.md). No Supabase, staging, production, account management, migration application, deployment or Git index operation was performed.

## Change and rationale

Pinned production `react-router-dom` to **7.18.5**, which resolves `react-router` to the same version. This replaces 6.30.6 and removes the old `@remix-run/router` dependency. Only the targeted Router dependency graph was updated; no blanket audit fix, React upgrade, framework/SSR conversion or routing redesign was introduced.

The two moderate package entries reviewed in P3-02 traced to [GHSA-wrjc-x8rr-h8h6](https://github.com/remix-run/react-router/security/advisories/GHSA-wrjc-x8rr-h8h6) and [GHSA-337j-9hxr-rhxg](https://github.com/remix-run/react-router/security/advisories/GHSA-337j-9hxr-rhxg). Both advisories identify 7.18.0 as the patched boundary. Fresh npm audit now returns **zero known vulnerabilities**. This supersedes P3-03's temporary Router disposition, not the separate production release gates.

Reviewed the version-specific [v6-to-v7 migration guide](https://reactrouter.com/7.18.5/upgrading/v6). The project's Node 24 and React 18 meet its minimum versions. `react-router-dom` remains the compatibility import surface in v7, so application imports remain intact. Lazy route components already live at module scope. The route tree has no multi-segment splat routes requiring relative-link restructuring; the global fallback remains `*`.

Immediately after upgrading, typecheck failed because `MemoryRouter` no longer accepts the old `v7_startTransition`/`v7_relativeSplatPath` opt-in props. Removed only those obsolete props from **14 adjacent test files**. Their previous opted-in semantics are part of v7. Assertions, expected destinations, timeouts and test selection were preserved. No application route, authentication policy, permissions or UI behavior was changed for this upgrade.

## CI changes

`.github/workflows/test.yml` now explicitly grants only `contents: read` and runs `npm audit --audit-level=moderate` after installation. A moderate-or-higher advisory makes verification fail. Existing Node 24, clean install, browser system dependencies, bounded workers, application/runtime typechecks, build, E2E and failure-artifact steps remain.

Audit findings depend on the advisory database at execution time. A successful audit is not a guarantee against unknown vulnerabilities. Do not suppress the gate or force-upgrade unrelated packages if a new finding appears; triage it.

## Clean-source verification method

Created a new source copy rather than modifying or checking out the original dirty worktree. It contains the current application, public assets, tests, scripts, migration/operation/function source, documentation and required configuration, including untracked implementation files. It excludes `.env` files, credentials, `.git`, old `node_modules`, build outputs, test results and developer caches. No user work was reset, stashed, staged, committed or discarded.

Verified **264 application/test/dependency/CI input files** against SHA-256 hashes generated from the workspace. The clean copy's workflow was refreshed after the permissions/audit gate change; all 264 hashes matched. Documentation added afterward does not change the verification inputs. The source copy is a snapshot of the proposed worktree, not proof that all files have been committed or are present in the current remote branch.

Two independent clean installations were performed:

- Windows temporary copy: `npm ci`, Node **24.21.0**, zero known vulnerabilities. No existing dependency directory or env file was supplied.
- Ubuntu under local WSL: new Linux source directory `/var/tmp/irm-p3-04-6CTLaC/source`, native Node **24.22.3**, npm **11.19.1**, clean `npm ci`. The Node runtime came from nodejs.org and its archive SHA-256 matched the official checksum. The installed browser is Playwright Chromium **v1255**, Chrome for Testing **159.0.8154.6**. Required Linux browser libraries were installed through Playwright's `install-deps chromium` step. This is local machine tooling, not an application or remote environment deployment.

Linux used the same repository commands as CI. Browser download and system-library installation were executed separately, equivalent to CI's `install --with-deps chromium`. The audit also runs independently. Ubuntu/WSL is not identical to GitHub's `ubuntu-latest` runner image, and the run does not exercise GitHub event permissions or artifact upload.

Temporary verification copies are evidence locations only. No repository command or dependency imports from them. The original workspace remains the source of the implementation.

## Results

| Check | Result |
| --- | --- |
| Targeted Windows Router regression suite | **32 tests passed across 7 files**, 13.16 seconds. Includes public fallback, private route wiring, login/setup/recovery/guard, shell and member detail navigation. |
| Fresh Windows `npm ci` | Passed; 304 packages installed, zero known vulnerabilities. |
| Fresh Linux `npm ci` | Passed; 303 packages installed, zero known vulnerabilities. Platform-specific optional dependencies explain the different counts. |
| Linux full unit/integration suite | **345 passed across 67 files**, 74.33 seconds. |
| Linux application/browser typecheck | Passed. |
| Linux trusted runtime typecheck | Passed. |
| Linux production build | Passed, 2,431 modules transformed. |
| Linux browser suite | **19 passed**, 21.0 seconds. |
| Linux `npm audit --audit-level=moderate` | Exit 0, zero known vulnerabilities. |
| Fresh workspace npm audit | Exit 0, zero vulnerabilities at every reported severity. |
| SHA-256 source comparison | Passed for all 264 verification inputs. |
| Linux server cleanup | Fresh loopback bind confirmed port 4178 is free after tests. |
| Diff whitespace | `git diff --check` passed. |

The first Linux browser attempt failed because the manually prepared source copy omitted `playwright.config.ts`. Without it, Playwright used default discovery and tried loading Vitest files. The missing repository file was copied, added to the hash manifest, and the full browser suite then passed using the actual repository configuration. No application assertion or timeout was changed for this preparation error. The earlier unit/typecheck/build results used identical inputs and were unaffected.

Changed files are `package.json`, `package-lock.json`, `.github/workflows/test.yml`, the 14 test wrappers containing the obsolete future flags, and the linked security/project/testing/roadmap documentation. The affected wrappers are `src/App.test.tsx`, `src/layouts/AdminLayout.test.tsx`, and the ServiceAttendance, AdminGuard, AdminSetupPage, Login, PasswordRecoveryPage, DashboardPage, MemberDashboard, GroupsPage, ConnectedMembers, MemberDetailsModal, MemberRefinement and MembershipReportsPage tests in their existing feature directories. Application implementation and browser test assertions are unchanged.

Non-failing output included the existing React 18 `fetchPriority` DOM warning in the public hero test, `whatwg-encoding` deprecation, and npm notices about unapproved optional package install scripts. Those were not hidden or treated as dependency advisories. The required build/browser execution must pass independently; no assertion or timeout was weakened to clear a warning.

## Reproduction

Use a source checkout containing the proposed files, Node 24 and npm:

```sh
npm ci
npm audit --audit-level=moderate
npx playwright install --with-deps chromium
npm test -- --maxWorkers=2
npm run typecheck
npm run typecheck:runtime
npm run build
npm run test:e2e
```

Use `npm.cmd`/`npx.cmd` where PowerShell execution policy blocks `.ps1` shims. On Windows use `npx playwright install chromium`; Linux system-library installation requires the appropriate local administrative access. The mocked browser suite needs no Supabase instance or env file.

## Status and next step

Router advisory remediation is implemented locally. Clean installation and the local Linux CI reproduction are distinct from a hosted GitHub Actions run. Hosted execution, checkout from the eventual reviewed commit, and failure-artifact upload remain pending; no push or remote workflow dispatch was performed.

Next is PM review of P3-03/P3-04 evidence and a decision on the concrete disposable staging target/actions. Do not infer authorization to apply migrations 009–010, configure/deploy the Edge Function, designate an operator or invite accounts. UM-01 remains **locally implemented, pending isolated staging acceptance**. Production remains **HOLD**.
