# P3-12 - Source scope review and user-controlled push handoff

November 16, 2026 (Asia/Manila). **Prepared commit candidate only. Nothing staged, committed or pushed. The user will perform the push.** Production HOLD and P3-11's staging limitations remain.

## Assessment

The current dev working tree is an integrated application snapshot, not a small UM-only patch. HEAD is ca7fe46b5f64ed33481d4645bdd693319e72220c. Relative to that commit, the candidate includes connected administrator business features, shared UI/data/auth foundations, public check-in removal/public styling, User Management and reviewed forward migrations, test/CI foundations, staging tooling, email source and documentation. Selecting only Users/Edge files would omit required shared providers, services, routes and supporting tests. Do not present this commit as only a resend fix.

Recommend one coherent source commit for this already-integrated tree rather than reconstructing artificial historical commits from mixed files. This is a proposal for reviewing the existing scope, not fresh authorization for every older feature or production deployment. It does not claim a new line-by-line security audit of all source; selected integration boundaries and completeness were reviewed against the current test evidence.

## Exact proposed selection

[Literal Git path list](P3_12_COMMIT_PATHS.txt): **374 paths**, comprising **336 additions, 25 modified paths and 13 tracked deletions**, including this report and its two review metadata files. The preexisting change set was 38 tracked changes and 335 untracked files. Two unrelated/generated files are deliberately excluded, while three review files are added. No existing file was deleted, moved or discarded to create this proposal.

| Group | Included scope / rationale |
| --- | --- |
| Application and public assets | Current src tree, index/styles/theme and required public asset. Keep providers, auth guards, feature pages, adapters, query cache, shared UI, current wrappers and tests together. |
| Existing tracked deletions | Old src/components/ui files, src/lib/supabase.ts, public Attendance page and src/pages/admin wrappers. Current code imports their src/ui, src/services and feature/page replacements. Stage the listed deletions with the replacements, rather than restoring obsolete routes. |
| Tooling and dependencies | package.json and lockfile together, test/typecheck/build configs, isolated Playwright fixture/server, CI workflow, gitignore and placeholder staging env template. Full local Supabase config contains local callbacks, not approved hosted production settings. |
| Database and trusted boundary | All thirteen migration files and the complete user-management function, plus the documented provisioning/verification operations. Preserve previously applied migration bytes. |
| Staging operations and tests | Target-pinned guarded drills, anonymous staging suite and local launcher. Retain the exact SMTP-535 repair SQL together with stagingSmtpReconciliation.test.ts, which reads that file. It is historical, one-off guarded operator evidence, never an automatic migration or CI hosted operation. The old checkpoint makes a repeat repair fail. |
| Email files | Three HTML source templates, preview and README. The magic-link file is optional source, not evidence that a login flow or hosted template was enabled. |
| Documentation and QA evidence | Project/security/architecture/requirements/access guidance, specifications, sprint reports, this review lane, correct docs/testing/e2e.md, and existing fictional visual fixture/screenshots/results referenced by the visual verification script/reports. |

Excluded but preserved locally:

- docs/e2e-testing.md: describes a different Firm B/Clio/Convex project. The actual project runner and CI use docs/testing/e2e.md. Committing this unrelated guide would mislead future maintainers.
- emails/irm-auth-email-templates.zip: generated delivery copy; HTML source is selected. It is not a runtime or CI input.
- Actual env files, .staging state/credentials/checkpoints, dependency/build outputs, browser failure artifacts and local tool metadata remain outside Git selection under the existing ignore rules. The candidate contains only the existing placeholder env templates, not actual environment files.

The literal path list explicitly includes the paired staging repair SQL/test and docs/testing/revision-iv/fixture.html required by the manual visual runner. No selected executable imports the unrelated Clio guide or generated ZIP.

## Review and evidence

All **287 P3-11 hashed source inputs still match** their tested bytes. All original twelve applied migration hashes match their P3-05 manifest; migration 011 is included as the subsequent forward change. **674 relative JavaScript/TypeScript imports** were checked against the selected resulting tree; no missing import was found. This is import completeness, not proof of runtime correctness in every branch.

Reviewed the route/provider/auth/sidebar integration, removed-path replacements, member/Giving data access boundary, config/dependency changes, isolated E2E lifecycle and CI commands. The workflow declares read-only repository permissions, Node 24, npm ci, moderate audit gate, Chromium/dependencies, local unit/type/runtime/build/E2E checks and failure-only artifacts retained seven days. It contains no staging or production deployment step and no hosted write drills. External hosting auto-deploy connections were not inspected; this report does not establish what an external hosting service does when the user pushes.

The latest unchanged-source evidence is **384 tests / 70 files**, **21 mocked browser scenarios**, both typechecks, production build and **zero dependency vulnerabilities**, recorded in P3-11. No full suite was repeated merely for producing this review/path list. Prior hosted invitation/resend/Gmail and read-only grant evidence remain P3-06/P3-10/P3-11. Hosted GitHub Actions has not run on a committed candidate yet. Current source selection is complete for those local checks but still requires the user's review of the broad existing scope.

The companion [content manifest](P3_12_SOURCE_SCOPE.tsv) records status and SHA-256 for the 371 preexisting selected paths (358 existing files and 13 deletions). The three generated decision metadata files are selected but excluded from their own content hash list to avoid self-reference. Manifest SHA-256: 0835596090bdcd44ad464987e2f9dff8e6c8e0a108d2a2da6bbfb2fcd7d4c059. A final comparison verified no selected contents/status or tested source inputs changed during preparation.

## Suggested commit and review description

Suggested title: **feat: establish connected administrator workspace and verified user management**

Suggested description:

Replace administrator previews with connected, active-administrator-protected Members, service attendance, Giving, Reports and Settings, with shared records and audit/revision enforcement. Add System Operator-only account management with separate invitation acceptance and activation, deactivation protection, audited failure recovery and branded Auth email source. Remove public check-in while preserving private attendance and the public church site.

Add reproducible isolated unit/database/browser verification, runtime typechecking and GitHub Actions. Staging has thirteen migrations and the verified User Management function; controlled invite/resend/cancellation and Gmail branding passed. Production remains HOLD, with the documented hosted recovery/business-browser/operational acceptance limits retained.

Validation: 384 local tests, 21 mocked browser scenarios, both typechecks, build and zero-vulnerability audit. Local Linux reproduction is prior evidence; hosted CI awaits the user-pushed reviewed commit.

## User execution handoff

Review the linked literal file list, the intended broad scope and excluded files before staging. These commands are guidance only; the assistant did not run them:

~~~powershell
git add -A --pathspec-from-file=docs/reports/P3_12_COMMIT_PATHS.txt
git diff --cached --stat
git diff --cached --check
~~~

Inspect the staged contents, including deletions and the paired migration/function/test changes. If the scope differs from the reviewed list, stop and re-review rather than adding everything. Do not discard unrelated work. A commit must record the reviewed source and metadata; this task has not authorized the assistant to create it. The user controls the eventual push and chosen remote/branch. No automated staging, commit, branch switch or push occurred.

After the user pushes the reviewed commit to the intended review branch, inspect the actual GitHub Actions checkout SHA and every gate. Record the run/result URL and actual artifact behavior; do not substitute local success for a hosted result. Revisit the P3-11 open staging and operational release decisions separately. A source commit/push is not production approval.

Final integrity check: the literal list matches all current changes except the two documented exclusions; all 358 selected preexisting file hashes and thirteen deletion states match the content manifest. All 287 P3-11 tested inputs remain unchanged. The three decision metadata files are explicitly excluded from content hashing to avoid self-reference, but included in the proposed Git selection. Content manifest SHA-256: 0835596090bdcd44ad464987e2f9dff8e6c8e0a108d2a2da6bbfb2fcd7d4c059. HEAD/branch remain unchanged and the index remains empty. No new regression run is claimed for these documentation-only planning artifacts.
