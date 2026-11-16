# IRM Cupang — Current Project State Audit

Assessment date: **November 14, 2026 (Asia/Manila)**. Reviewer: Codex, acting as software architecture and engineering auditor. Release recommendation: **HOLD**.

## 1. Executive Summary

The working tree contains a substantial, connected administrator ChMS, well beyond the original frontend prototype. Members, service attendance, Giving, Dashboard, Reports and Settings have real Supabase adapters and supporting migrations. Public check-in is explicitly a disconnected preview. User administration and public content editing are absent. Groups is a read-only view of the five primary member categories, not fellowship management.

**Project health: functional local foundation, incomplete release assurance.** TypeScript and the production build pass. The current full test run has **279 passing tests and one failure across 61 files**. The failing Settings test is reproducible alone: it queries the exact label `Pastor`, while the implementation renders `Resident Pastor`. This is a test/implementation contract mismatch, not evidence that the Settings save RPC is broken. Earlier reports of 280 passing tests do not describe this exact working tree.

The original product direction remains recognizable: a public church site and administrator-only member, attendance, giving and reporting tools. Subsequent delivery expanded it with destructive recovery tools, exports, charts and extensive UI refinements. Release verification, public check-in, privacy/recovery governance and administrator lifecycle work have not caught up. There is no standalone approved, versioned roadmap in the inspected repository; the roadmap below reconstructs objectives from the canonical brief, requirements, specifications and delivery sequence. A defensible overall completion percentage cannot be derived from those documents.

Latest execution records report hosted migrations through 008, including 005–007, as applied under earlier explicit authorization. Local hashes for 005–008 match those recorded execution hashes. **This audit did not query the hosted catalog or independently certify current remote state.** A migration execution record is not signed-in browser, staging, disaster-recovery or production release certification.

No demonstrated CRITICAL exploitable defect was established. HIGH release risks remain: unverified staging behavior, every active admin having financial and erase/restore authority, incomplete privacy/recovery ownership, and a delivery baseline largely outside Git history. Production remains on HOLD. No implementation fixes or remote actions were performed.

## 2. Repository and Documentation Inventory

### Repository baseline and audit scope

- React 18, React Router 6, TypeScript 5.6, Vite 6.4.5; TanStack Query, React Hook Form, React Hot Toast; Tailwind, Lucide, Recharts and jsPDF. `package.json` specifies Node 24.x.
- `src/pages/` holds route boundaries; eight domains exist under `src/features/` (auth, dashboard, members, groups, attendance, giving, reports, settings). `src/services/` holds connected adapters, `src/ui/` shared controls, and `src/test/database/` embedded PostgreSQL tests.
- Ten ordered SQL migrations exist in `supabase/migrations/`; three operator SQL files exist in `supabase/operations/`.
- `docs/` contains 56 files including specifications, sprint reports, setup/readiness documents and Revision IV screenshots/JSON. There are 61 test files under `src/`.
- Git history inspected: one commit, `ca7fe46 feat: initialize project with Vite, React, and Supabase configuration`. The working tree already contained extensive modified/deleted files and untracked feature, service, migration, specification and test directories. This audit assesses that working tree, not just HEAD. No existing changes were staged, reverted or committed.
- No applicable `AGENTS.md` was found in the repository file inventory. Local Impeccable instructions were consulted for the UI review; no interface changes were made.
- No environment values were read or published. No production/staging API, credential retrieval, remote migration, Auth modification or deployment was performed. Tests used local fictional fixtures and disposable PGlite databases. Build regenerated ignored local `dist/` output and TypeScript build metadata.

### Evidence and documentation hierarchy

| Source | Use and current reliability |
| --- | --- |
| `docs/PROJECT.md` | Original product objectives and exclusions; its “backend planned/pages do not use client” current-state claims are obsolete. |
| `docs/REQUIREMENTS.md` | Product acceptance intent plus accumulated updates; contradictory prototype, connected, fixed-header and pending-migration statements remain. |
| `docs/ARCHITECTURE.md` | Adopted feature/service/query architecture; older diagram and route choices still describe demo Dashboard/Reports and read-only Settings. |
| `docs/DATABASE.md`, `docs/SECURITY.md`, `docs/ADMIN_ACCESS.md` | Useful domain/security intent and historical decisions, but old no-finance/no-delete/MFA-required clauses are superseded. SQL is the inspected enforcement evidence. |
| `docs/DESIGN.md`, `docs/specifications/admin/*.spec.md` | Design and acceptance contracts; later Revision IV and mobile/report refinements supersede older geometry and disabled-control descriptions. |
| `docs/sprints/*.md` | Delivery claims and limitations, notably service attendance, giving-records, revision-ii/iii/iv, giving-navigation-refinement and reports-export-refinement. Historical test totals are not fresh results. |
| `docs/setup/REVISION_II_DEPLOYMENT.md` | Latest 005–007 execution/preservation record and recorded hashes; retain its release HOLD and do not rerun historical commands. |
| `docs/setup/REVISION_II_STAGING_VERIFICATION.md` | Most detailed isolation, HTTP identity matrix, rollback, concurrency, limits and recovery checklist; staging is explicitly not executed. |
| `docs/setup/REVISION_II_READINESS_REVIEW.md`, `REVISION_II_BLOCKER_RESOLUTION_REPORT.md` | Earlier readiness/fix evidence, not independent certification of the latest UI or hosted state. |
| `docs/sprints/revision-iii.md` | Later authorization/application of 008, recorded hash and SQL-role smoke check; genuine signed browser/JWT verification remains open. |
| `docs/testing/strategy.md`, `docs/testing/revision-iv/` | Test approach and retained fixture evidence. Older milestones and manual-check pending statements have different scope from later fixture checks. |

**Documentation discrepancies:** README still calls login a prototype, contains obsolete in-memory Members instructions and recovery deferral language, and omits some actual routes. Requirements says 005–007 are unapplied while the execution record says applied. Architecture contains both claims. PROJECT excludes fellowship and multiple roles, while the audit request asks to examine those boundaries; absence is a scope decision, not proof of a failed approved fellowship milestone. Monthly Visitors now means current visitor-status member registrations added this month, not public visits or attendance. Settings profile edits do not implement public content management: homepage content comes from `src/content/publicContent.ts`.

**Missing durable controls:** no standalone approved roadmap with milestone IDs/weights, no committed CI workflow or standard browser-E2E harness found, no numerical coverage report/threshold, no approved staging environment mapping, and no completed release/privacy/retention/provider-recovery sign-off. Local design tooling additionally reports a stale `.impeccable/design.json` and a surface brief targeting removed `src/pages/admin/Dashboard.tsx`; those are ignored tooling artifacts, not application defects. Consolidation is recommended separately; original documents were not overwritten.

## 3. Current Implementation Status

“Connected” below means a production route calls a real adapter backed by repository SQL, with relevant local test evidence. It does not mean that a genuine hosted user completed the workflow in this audit.

| Area | Actual implementation | Classification and remaining limits |
| --- | --- | --- |
| Public homepage | `pages/Home.tsx`, `components/layout/`, `components/sections/`, `content/publicContent.ts`: mission, vision, values, schedules, visit invitation and Facebook destination. | Implemented static website; additional contacts/history/leadership remain unconfirmed. No CMS. |
| Login/setup/recovery | `features/auth/`, `services/apiAuth.ts`, guarded subtree in `App.tsx`. Real password login, invitation password setup, reset request/update and local sign-out. | Connected; hosted email, redirects, renewal and legacy-factor recovery need verification. |
| Dashboard | `pages/Dashboard.tsx` selects `ChurchDashboard`; `apiAnalytics.ts` calls `church_dashboard` then `apiVisitorAnalytics.ts`. | Connected summaries/charts; old response rejected without `latestSunday`; latest remote contract not checked here. |
| Sidebar/navigation | `layouts/AdminLayout.tsx`, `layouts/admin/`: collapse, drawer, profile/public link/sign-out and mobile export dock. | Implemented and component-tested; current real-session responsive accessibility not certified. |
| Members | `pages/Members.tsx` explicitly sets `source="supabase"`; feature forms, modal profile, query/mutation hooks and `apiMembers.ts`. | Connected CRUD/archive/restore/delete, filters and exports; revisions guard changes. Linked historical rows can prevent hard deletion through RESTRICT FKs; archival remains available. |
| Groups/fellowships | `features/groups/GroupsPage.tsx` uses authorized Members and the five category constants. | Read-only category overview implemented. Separate fellowships, leader assignments and fellowship CRUD do not exist. |
| Attendance | `AttendancePage`, `ServiceAttendancePage`, hooks and `apiAttendance.ts`; services plus member/present pairs. | Connected services, paged filters, roster autosave and exports. No public visitor intake, approval/correction ledger or excused state in this connected model. |
| Giving | `GivingPage`, `GivingForm`, `useGiving`, `apiGiving.ts`, migrations 003/005. | Connected receipt register, optional member/Anonymous, type/method/date, exact amounts, revisions, summaries, delete and exports. Current create UI is date-only; legacy service links retained where appropriate. No payment processing or accounting ledger. |
| Reports | `pages/Reports.tsx` selects `ChurchReportsPage`; `apiAnalytics.report`, `apiReportSeries.ts`. | Connected monthly aggregates, weekly series, full attendee ranking, CSV/PDF exports; component/API/database tests. Multiple reads do not form a single consistent snapshot. |
| Settings | `features/settings/SettingsPage.tsx`, `services/apiSettings.ts`, migrations 005/006. | Connected revision-aware church profile, JSON backup, preview, merge restore and confirmed erase. Local recovery tests exist; hosted recovery/capacity not verified. One current test fails. |
| User management | Planned sidebar label, operator provisioning SQL; no user-management route/service/feature. | Not implemented as an administrator UI. Manual provisioning is not a lifecycle-management feature. |
| Visitor check-in | `pages/Attendance.tsx`: local form clears values and states nothing was submitted/stored. | Explicit preview only. No Supabase request, intake table, abuse control or review queue. |

Legacy `DashboardPage`/`MemberDashboard`, `ReportsPage`/`MembershipReportsPage`, attendance demo components, demo Giving and `mocks/fixtures/churchDemo.ts` remain for isolated workflows/tests. Their existence does not make routed connected pages mockups. Conversely, a demo correction-history test does not verify connected attendance correction history.

## 4. Roadmap Progress Assessment

This is an **updated status summary**, not a replacement approved roadmap. Objectives derive from PROJECT/REQUIREMENTS and the cited specifications. COMPLETE is used only for the bounded locally verified objective stated in the row. Hosted-dependent objectives remain PARTIALLY COMPLETE or NEEDS VERIFICATION even when their code exists.

| ID / original objective | Status | Evidence | Remaining requirements, dependencies and issues |
| --- | --- | --- | --- |
| M01 Public information website | PARTIALLY COMPLETE | Home/section components; publicContent; DESIGN approved-content update | Verify current public rendering; confirm remaining contacts/content. Depends on church approval; static editing only. |
| M02 Shared modular frontend foundation | COMPLETE | Eight domain folders; thin pages; shared UI/providers; typecheck/build pass | Bounded objective is source organization/buildability, not production certification. Some cross-domain coupling remains. |
| M03 Invite-only active-admin access | PARTIALLY COMPLETE | AdminGuard; apiAuth; foundation/password migrations; auth/database tests | Verify actual hosted invite/signup/redirect/session policy and administrator lifecycle; local signup config differs from strict invite-only intent. |
| M04 Member directory and primary categories | PARTIALLY COMPLETE | MembersPage/hooks/apiMembers; 001 foundation and 20261111000100; member/database tests | Hosted CRUD/reload/concurrency, privacy approval and linked-delete UX. Requires M03 and schema parity. |
| M05 Primary Groups overview (later approved scope) | COMPLETE | GroupsPage and GroupsPage.test; live directory adapter; group links | Bounded read-only overview verified locally; no fellowship/leader permissions implied. |
| M06 Administrator service attendance | PARTIALLY COMPLETE | Attendance/service components/api; 20261111000200; ServiceAttendance and SQL tests | Hosted concurrent/ambiguous saves; reconcile older review/correction requirements with newer checkbox model. Requires M03/M04. |
| M07 Giving receipt register | PARTIALLY COMPLETE | Giving feature/api; 003/005; givingRecords SQL and workflow tests | Hosted write/legacy-client verification and financial-authority sign-off. Requires M03, member/FK decisions. |
| M08 Dashboard and reports | PARTIALLY COMPLETE | ChurchDashboard/ChurchReportsPage; analytics/reportSeries; 005/008 and tests | Genuine hosted contract checks; concurrent-read reconciliation and signed acceptance. Depends on M04/M06/M07. |
| M09 Filtered CSV/PDF exports | PARTIALLY COMPLETE | apiExports/utils/exports; 007; export/report tests | Hosted permissions/pagination under edits, visual PDF QA and export custody. Depends on source-data authorization. |
| M10 Settings and application recovery (Revision II) | PARTIALLY COMPLETE | Settings/apiSettings/backupValidation; 005/006; release SQL tests | Reconcile failing test; isolated hosted recovery, limits, operator ownership. Requires M03 and approved target. |
| M11 Public visitor/member intake | PARTIALLY COMPLETE | Public Attendance preview | All persistent intake, minimal public endpoint, abuse prevention, consent/retention and staff review missing. Requires approved design and privacy policy. |
| M12 Public content administration | NOT STARTED | Requirements planned; no CMS route or backing content model | Define editable content, publishing/approval and storage; church-approved scope first. |
| M13 Administrator user management | NOT STARTED | Requirements planned; only operator SQL/onboarding exist | Invite/deactivate/reactivate UI, audited server boundary and last-admin protection; scope/owner approval required. |
| M14 Revision II–IV actual hosted rollout | NEEDS VERIFICATION | Deployment record and revision-iii report; local 005–008 hashes match | Records report SQL applied; current catalog/types, actual JWT/HTTP and old/new browser behavior unverified. No claim of deployed frontend. |
| M15 Isolated staging acceptance | BLOCKED | REVISION_II_STAGING_VERIFICATION explicitly not executed | Approved isolated reference/frontend configuration/test identities and authorization not documented. Production credentials cannot fill this dependency. |
| M16 Production release and operational acceptance | BLOCKED | HOLD across setup/security/revision reports | M15, clean validation/baseline, privacy/recovery/authority decisions and independent release approval. |

**Summary:** 2 COMPLETE bounded local milestones, 9 PARTIALLY COMPLETE, 2 NOT STARTED, 1 NEEDS VERIFICATION and 2 BLOCKED in this reconstructed 16-item inventory. These counts are not weighted project completion. Fellowship management, Treasurer/Leader roles, payments, payroll and full accounting were excluded from the initial brief and are not silently added as overdue approved milestones.

Alignment judgment: architecture and main ChMS domains remain aligned; verification and operational governance lag behind repeated UI refinement and new privileged recovery functionality. Pause discretionary enhancements until the release baseline and staging evidence are dependable.

## 5. Frontend Assessment

Implementation integrity: **coherent at source level**. Public and admin interfaces share identity and tokens while feature folders and controls support operational tasks. `ui/Modal`, `TextField`, `DataTable`, `ExportDropdown`, charts and the responsive drawer provide reusable behavior. Tests exercise focus restoration, Escape, labels, row keyboard interaction, loading/error states, mobile export routing and reduced motion. Native dialogs and server-confirmed mutation feedback are sound choices.

The latest design contracts describe sidebar-owned navigation, modal member profiles, two-column phone cards, Recharts metrics, date-only Giving and mobile export placement; corresponding code exists. Old fixed-header, disabled-controls and standalone-profile clauses are historical. Monthly Visitors is not an attendance metric. The connected roster has boolean present/absent semantics; the demo session/review/correction design does not describe production routes.

Fresh source detector: `.agents/skills/impeccable/scripts/impeccable.cmd detect src/ --json` returned `[]`, exit 0, with existing project configuration. This is pattern detection, not a rendered WCAG or performance pass.

| UI dimension | Assessment |
| --- | --- |
| Accessibility | Source provisions and meaningful component tests exist; current rendered contrast, screen-reader behavior and complete keyboard routes not independently certified. |
| Performance | Route lazy loading and bounded main listing APIs exist; Groups/full rosters/report enrichment still load complete datasets. Build sizes below show secondary chart/PDF cost. No new runtime measurement. |
| Theming | Central Tailwind palette and scoped admin CSS; source detector found no configured violations. Dark mode is not an approved requirement. |
| Responsive behavior | CSS plus historical Edge fixtures support phone/tablet intent; latest working tree not freshly rendered by this audit. |
| Integrity | Feature route/data wiring verified in source; static public content and explicit check-in preview avoid presenting fake submissions as live data. |

Numerical UI scores are withheld because no fresh rendered audit was performed. Retained `docs/testing/revision-iv/browser-results.json` records no horizontal overflow at its fixture sizes, with screenshots at 1440/1024/768/390/360. The script blocks Supabase requests and exercises a dashboard fixture, not signed-in end-to-end access. Later sprint reports claim real-shell fictional fixture checks at 1440/768/390/360; most transient fixtures were removed, limiting reproducibility. No cross-browser, touch-device or assistive-technology certification follows from those records.

## 6. Backend and Database Assessment

### Migration inventory and ordering

| Version | Purpose |
| --- | --- |
| 20261110000100 | profiles, five member_categories, members, audit_logs; active-admin helper, grants/RLS, immutable identities and audited profile/member changes |
| 20261110000200 | owner-approved password-only access; removes mandatory aal2 from active-admin helper |
| 20261111000100 | optional member contact/address, statuses and revision-aware audited member deletion |
| 20261111000200 | services, unique date/time, member presence pairs, FKs/RLS and attendance update trigger |
| 20261111000300 | Giving receipts, validation/audit triggers, save/delete/list/options and profile presentation helper |
| 20261111000400 | administrator listing/pagination contracts |
| 20261111000500 | giving_method, legacy/v2 compatibility, church_settings, shared analytics and audit actions |
| 20261111000600 | application snapshot, validation/preview, merge-only restore and confirmed erase |
| 20261111000700 | authorized filtered/batched exports |
| 20261112000800 | refined dashboard contract |

Lexicographic timestamp ordering is deterministic; repeated short “001/002” suffixes span different dates and do not duplicate full versions. `revisionIIRelease.test.ts` loads the sorted full chain into PGlite. All database test files passed in the current full run, supporting local schema/function compatibility.

Local SHA-256 values match deployment records: 005 `00d3bc03b18c1865f836d41b7be1acc14ce734fb578e611c8589d7363afcdfd6`; 006 `94d153608cd0197c816a0fc85acf5ff0e6d10cb1ac6f8d67e55e31ee9412230a`; 007 `b46fc4e4296180c6cc0c8cd33e56cd907995981ba25a2675b820d5d98c901158d`; 008 `4313bbb2e42ef85084afa427eedaa0117b2a89b8b2c19f05db52ab7eaeda9700`. Matching local files and historical records does not replace remote checksum/catalog inspection. Treat recorded applied migrations as immutable and propose forward migrations for future changes.

### Data integrity and APIs

Typed Supabase integration is real (`services/supabase.ts`, `types/database.generated.ts`); only URL/publishable variables initialize the browser client. Services use table reads and explicit RPC contracts rather than fake success. Members and Giving use revisions; Giving validates numeric precision and idempotent create IDs. Unique service date/time and service/member constraints, restricted FKs and before-update triggers protect identities and relationships. Anonymous and unapproved users do not receive directory access through application RLS.

Services/attendance have indexes for recent services, member lookup and present counts; Giving has date/member/service indexes. Main lists are server-paginated. Full-directory operations, report enrichment and exports page through larger datasets. Paged reads can observe intervening changes; `apiAnalytics.report` combines a report RPC with subsequent table reads, so summary and detailed charts need not share a database snapshot.

`apiAttendance.setPresent` performs upsert on the service/member pair without an expected revision. UI locks prevent duplicate writes in one browser, but two admins can overwrite each other's choices. The attendance trigger preserves identity and updates timestamps; it does not add actor/reason/history. No service/attendance mutation audit writer appears in the chain. Member, profile, Giving, settings and recovery auditing must not be described as complete attendance audit coverage.

Recovery is more than a mockup: 006 checks active-admin authority and exact confirmation, validates payloads, locks business tables, revalidates and performs transactional merge/erase with audits. Identical records skip; conflicts abort; accounts/profiles/audit contents are excluded from snapshots. Restore limits are 20 MiB and 50,000 rows per collection; canonical service time is `HH:MM:00`. Prior local benchmark evidence includes a 26,000-attendance restore around 16 seconds in one run, with variation under load. This audit did not rerun that benchmark, and those validation limits do not certify hosted timeout/memory capacity.

Hard deletion of a member referenced by attendance or Giving is rejected by RESTRICT relationships. That preserves history, but the frontend's generic ambiguous-operation error does not explain the archival alternative. Changing it to cascading deletion would require a separate data-retention decision.

## 7. Architecture Assessment

The intended modular architecture is substantially followed. Route files select features; domain views/hooks own workflows; services own Supabase traffic; reusable UI is centralized. Query owns async state, React Hook Form owns field state and local React state owns disclosures. Members and attendance have focused hooks and types; tests are colocated. Not every feature needs empty services/hooks/types folders to qualify as modular.

Useful boundaries include repository injection for isolated tests, generated DB types, private cache clearing and generation checks that suppress late results/downloads after account changes. Query retries and automatic write retries are disabled, making ambiguous writes explicit instead of silently duplicated.

Maintainability exceptions: Settings, Reports and Dashboard contain more inline orchestration than Members; several RPC JSON results are asserted into domain types rather than comprehensively runtime-decoded; analytics/reports consume member-domain dates/types and services import domain validation. `apiReportSeries.ts` is densely formatted. These are bounded debts, not reasons to replace the architecture. Add contract validation where an incompatible response would misstate data, and extract orchestration only when new behavior makes it hard to test.

Legacy demos/repositories increase conceptual surface area; names such as `useDemoQuery`/`loaderKey` also survive in connected modules. Preserve useful tests, document live route choices, and remove genuinely unused code only after usage analysis. No broad refactoring is justified before staging assurance.

## 8. Testing and QA Assessment

Fresh audit results:

| Command | Actual result |
| --- | --- |
| `npm.cmd run typecheck` | PASS, exit 0; incremental writes disabled |
| `npm.cmd test -- --maxWorkers=2` | Initial sandbox launch failed before collection because esbuild could not read an ancestor directory; same command with approved local filesystem access ran: **279 passed / 1 failed; 60 files passed / 1 failed; 68.36 seconds** |
| `npm.cmd test -- src/features/settings/SettingsPage.test.tsx --maxWorkers=2` | **3 passed / 1 failed**, 3.04 seconds; same exact-label mismatch, not a concurrency timeout |
| `npm.cmd run build` | PASS, exit 0; Vite 6.4.5, 2,418 transformed modules, 9.44-second Vite stage |
| Impeccable source detect, above | PASS, `[]`; no rendered certification |
| Local migration hash comparison | 005–008 equal their documented execution hashes |

Build emitted public/main JS about 232.41 kB (75.99 kB gzip), secondary Charts 427.79 kB (123.18 gzip), jsPDF 390.79 kB (128.83 gzip), Supabase 229.15 kB (59.73 gzip), and CSS 76.06 kB (15.47 gzip). Lazy boundaries limit initial-route impact; these sizes alone do not demonstrate poor interaction performance.

Failure evidence: `SettingsPage.test.tsx:46` and later line querying `getByLabelText("Pastor")` conflict with `SettingsPage.tsx` label `Resident Pastor`. The test stops before verifying the save scenario. Recommend reconciling the approved label and test, then rerunning the entire suite; do not waive the failure or rewrite historical passing evidence as a current pass.

Coverage is meaningful across forms, mutations, errors, cache clearing, report calculations, exports, and non-superuser SQL authorization/transaction behavior. `revisionIIRelease.test.ts` uses local auth stubs, the full migration chain, confirmation/preservation checks and restore assertions. This tests PostgreSQL semantics, not authentic Supabase JWT validation, GoTrue, mail delivery, PostgREST exposure or network cancellation behavior.

No numerical code coverage was generated. No lint command/config exists. `scripts/verify-revision-iv-browser.mjs` imports Playwright from a temporary external path and expects a running local Vite fixture; it is not a reproducible clean-checkout E2E dependency. It was inspected, not executed. Missing critical assurance includes genuine hosted identity/RPC matrix, invitation/recovery flows, two-admin conflicts, paged-report consistency, timeout reconciliation, real workload recovery, cross-browser/accessibility and visual PDF inspection. No production/staging data was used to fill those gaps.

## 9. Security Assessment

| Concern | Observed enforcement / outstanding evidence |
| --- | --- |
| Invite-only administration | No public signup UI; active profile approval gates admin routes and data. Auth signup restriction itself is unverified remotely. Local `[auth].enable_signup=true` allows identity registration even though it does not grant an active profile. |
| RBAC | Current authorization is one active-administrator boundary. No Treasurer, Fellowship Leader, per-feature permission or fellowship ownership model exists. All active admins can access finance, exports and recovery. |
| Financial restriction | Anonymous/unapproved/inactive denial and audited scoped writes exist. Separation between an ordinary admin and Treasurer does not. Do not assign limited staff roles while assuming that separation. |
| Member privacy | Admin-only RLS, memory-only application Query cache and cache clearing exist. Downloads and backups contain sensitive data. No approved retention/consent/access-review evidence. Supabase Auth session storage is separate from memory-only application record caches. |
| Public check-in | No persisted endpoint or public member search exists, so preview does not expose the directory. Before connection, implement minimal intake, abuse resistance and review without broadening public table grants. |
| RLS / RPCs | Latest helper checks authenticated active profile, not aal2. Reviewed privileged functions pin empty search paths, qualify objects and restrict execute grants. Local SQL security tests pass. Hosted exposed schemas/JWT/RLS parity remains unverified. |
| MFA | Mandatory MFA was explicitly removed by owner decision in migration 20261110000200. This is an approved policy change, not an accidentally missing feature. Historical MFA acceptance cases must not be used as the current contract. |
| Recovery | apiAuth maps legacy insufficient-aal and reauthentication errors. Docs report a retained hosted factor/operator follow-up; current factor state unknown. No Auth changes attempted. |
| Configuration/secrets | Browser source uses only named URL/publishable variables; real env files ignored. No env values read and no exhaustive secret scan or hosting-environment audit claimed. Local minimum password 6 differs from frontend recovery minimum 12. |
| Privileged recovery | Active-admin check, typed confirmation, validation and transactional audits exist. No separate permission or fresh-password step is required. Backups are plaintext and omit identities/audit history; custody and full provider recovery remain operational decisions. |

The source demonstrates important protections. It does not establish that the current hosted environment has all intended settings or that a SQL-role smoke check is equivalent to a signed end-user request. No external legal/compliance determination is made by this repository audit.

## 10. Deployment Readiness

**Production frontend release remains HOLD.** There is no approved isolated staging reference/environment mapping in the inspected handoff and no completed staging certification. Existing production references must not be treated as staging.

Historical execution evidence is specific: 005–007 were applied with preserved identity/business/audit fingerprints and generated public types; 008 was applied later with SQL-role dashboard smoke checks. This is stronger than “schema only proposed,” but weaker than current remote parity and browser acceptance. No migration should be replayed based on the older pending checklists.

Release prerequisites: freeze a reviewable source baseline; restore a passing suite; approve distinct staging configuration and fictional identities; inspect exact target/version/hash/API exposure; exercise actual JWT/HTTP denials and allowed workflows; verify recovery under realistic limits and interruption/concurrency; approve privacy, financial/destructive authority, backup custody and provider recovery; review dependencies and browser/PDF acceptance; obtain independent PM release authorization.

No new dependency vulnerability assessment was performed. Prior reports mention residual moderate Router advisories; that is historical unresolved evidence, not a current advisory count. No dependency changes or installations occurred. Deployment hosting, SPA deep-link rewrites, headers, monitoring and production environment separation are not certified by a successful Vite build. No committed CI/release configuration was found in the inspected file inventory.

## 11. Technical Debt and Risks

Severity describes impact if left unresolved. Verification gaps are distinguished from demonstrated defects. No confirmed CRITICAL finding; **5 HIGH, 7 MEDIUM, 2 LOW** findings below.

| ID / severity | Finding, evidence and impact | Recommended resolution |
| --- | --- | --- |
| R01 HIGH | Staging/actual hosted acceptance missing (`REVISION_II_STAGING_VERIFICATION`). Wrong contract, permission or recovery behavior could reach real records despite passing local SQL tests. | Approve isolated target and execute the existing identity/compatibility/recovery checklist before release. |
| R02 HIGH | One active-admin permission covers finance, export, erase and restore (helper, 003/006/007). Intended limited staff would receive excessive authority. | PM must accept administrator-only access explicitly or approve scoped permissions before adding staff. |
| R03 HIGH | Privacy/retention, plaintext backup custody and provider recovery ownership lack completion evidence (SECURITY and staging checklist). Application JSON omits Auth/profiles/audit. Data loss or disclosure recovery is not operationally established. | Assign owners/retention, encrypted storage and isolated recovery drill; distinguish application restore from provider recovery. |
| R04 HIGH | Most implementation/migrations/specs/tests are untracked or modified relative to the only commit. A HEAD build cannot reproduce this assessment. | Prepare a reviewed, secret-free source baseline with manifest/hash and complete checks; preserve existing work. No commit performed here. |
| R05 HIGH | Invite-only hosted Auth/recovery settings not certified; local signup enabled, weak password minimum and documented legacy-factor issue (config/apiAuth). Possible unwanted registrations/account recovery failure; not an RLS approval bypass. | Verify isolated/hosted intended policy; resolve legacy-factor recovery through separately authorized operator action. |
| R06 MEDIUM | Deterministic Settings test failure (`SettingsPage.test.tsx:46` vs `SettingsPage.tsx` label). Suite is not green and profile-save scenario is unverified by this test. | Reconcile approved label/assertions and rerun focused/full checks. |
| R07 MEDIUM | No connected attendance/service actor audit; attendance upsert has no revision (002/apiAttendance). Cross-admin last-write-wins changes cannot be reconstructed from a correction ledger. | Approve required attendance history/concurrency semantics, then add a narrowly scoped audited/revision-aware workflow if needed. |
| R08 MEDIUM | Reports combine separate RPC/table requests; exports use offset pages (apiAnalytics/apiReportSeries/apiExports). Concurrent edits can yield inconsistent totals, omissions or duplicates. | Test concurrent reads; select a snapshot-based export/report contract or explicitly approve weaker consistency. |
| R09 MEDIUM | Synchronous restore locks multiple business tables; prior large fixture restores take seconds to tens of seconds (006/staging report). Hosted gateway timeout could leave uncertain completion and prolonged locks. | Measure safe supported workload/timeouts/cancellation and define reconciliation before retry; do not relax atomicity. |
| R10 MEDIUM | Canonical docs retain contradictory current states, role/MFA rules and applied/unapplied instructions. Operator may use an obsolete migration or security procedure. | Publish PM-approved current-state index and separate historical records without rewriting immutable migration history. |
| R11 MEDIUM | No reproducible CI/browser suite or current coverage/lint/dependency status (package/scripts/testing strategy). Temp-path browser dependency undermines clean-checkout verification. | Establish controlled local/CI checks and declared isolated browser tooling; reassess dependencies without blind upgrades. |
| R12 MEDIUM | Linked member deletion fails through RESTRICT FKs; generic failure gives no clear archive advice (001, 002, 003, member mutations). Users may repeatedly retry an impossible deletion. | Test referenced-member deletion and provide archival guidance while preserving history. |
| R13 LOW | JSON RPC casts and dense service formatting weaken contract readability (apiAnalytics/apiReportSeries/apiSettings). Schema drift can reach rendering before detection. | Add targeted runtime response checks when contract work next touches these paths; avoid broad refactor. |
| R14 LOW | Legacy demo/current naming and ignored stale design artifacts obscure authority. Historical browser fixtures are not current route acceptance. | Document live route map and refresh tooling artifacts only in an approved cleanup task. |

## 12. Prioritized Recommended Next Steps

These are proposals only. Complexity: Small = bounded change/review, Medium = cross-layer workflow or verification, Large = permission/domain/operational program. Dependencies refer to task IDs below. No proposed task has begun as implementation.

### Priority 1 — Blockers and foundational work

| Task | Description / justification | Dependencies | Expected deliverables / acceptance criteria | Required tests | Complexity |
| --- | --- | --- | --- | --- | --- |
| P1-01 | Reconcile Settings label contract and establish green baseline; remove demonstrated release-check failure (R06). | PM approval of repair; approved UI wording | Minimal test/UI correction consistent with intended label; focused save validation executes; all 280 current cases pass, typecheck/build pass, no assertion disabled. | Settings validation/revision-save suite, full controlled suite, typecheck/build | Small |
| P1-02 | Freeze a reviewable source baseline and reconcile status index (R04/R10). | P1-01; owner review of existing changes | Reviewed source/migration/doc inventory, immutable hashes, clean-checkout instructions and explicit historical/current document hierarchy; no credentials or unrelated tooling committed; original roadmap retained. | Fresh-checkout install in authorized environment, full tests/typecheck/build; hash comparison | Medium |
| P1-03 | Approve access, privacy and recovery operating policy (R02/R03/R05). | PM/church decisions | Written admin-only versus scoped-role decision; erase/export authority; retention/backup storage/owners; provider recovery and intended Auth policy; release remains HOLD pending evidence. | Tabletop permission/restore scenarios and policy-to-RLS checklist; no live mutations | Medium |
| P1-04 | Designate and verify isolated staging, then execute release checklist (R01/R09). | P1-02/P1-03; explicit environment/operation approval | Separate target/frontend/test identities, exact schema/type parity, sanitized evidence matrix, recovery reconciliation/workload limits; all required denials and allowed workflows pass, no production credentials/data used. | Genuine JWT anonymous/inactive/unapproved/active HTTP; invite/recovery; old/new Giving; conflict/erase/restore/rollback in disposable staging; multi-client/timeouts | Large |

Immediate next implementation proposal: **P1-01**, followed by P1-02 and staging preparation. PM can approve policy decisions concurrently; no frontend feature expansion should delay staging assurance.

### Priority 2 — Core application development

| Task | Description / justification | Dependencies | Expected deliverables / acceptance criteria | Required tests | Complexity |
| --- | --- | --- | --- | --- | --- |
| P2-01 | Implement administrator lifecycle if retained in initial scope; manual provisioning is not user management. | P1-03; approved permission design | Invitation/status management with trusted server boundary, audit and concurrent last-admin protection; browser cannot directly self-approve. If scoped staff required, server/RLS finance/group restrictions delivered before invitations. | Self-escalation/unauthorized denial, duplicate invites, deactivation retained JWT, last-admin concurrency, audit rollback | Large |
| P2-02 | Replace public check-in preview with approved minimal intake and review; fulfill original visitor objective. | P1-03; privacy/fields/abuse controls approved; staging available | Minimal public intake, service binding, rate/duplicate controls, staff review and retention; no public directory browsing and no member account required. | Anonymous valid/invalid requests, abuse/duplicates, forged member claim, privacy acknowledgement, review authorization, browser end-to-end | Large |
| P2-03 | Decide and implement connected attendance correction/concurrency contract (R07). | P1-03; reconciliation of old/new attendance requirements | Document whether audit/reason/revision is required; if approved, forward migration/API/UI preserving existing attendance and counts; conflicting writers receive clear feedback. | Two-admin writes, actor/history preservation, uniqueness, audit failure rollback, exports/aggregates regression | Medium |
| P2-04 | Implement public content editing only after explicit scope confirmation; Settings profile currently does not publish homepage content. | Church-approved fields and publishing ownership; P2-01 where needed | Narrow approved editor/version/publish contract, or explicit decision to keep repository-managed content; no invented church facts. | Unauthorized publish denial, draft/approved content, validation, public render regression | Medium |

### Priority 3 — Quality and security

| Task | Description / justification | Dependencies | Expected deliverables / acceptance criteria | Required tests | Complexity |
| --- | --- | --- | --- | --- | --- |
| P3-01 | Local E2E foundation implemented; broader audit scope remains partial. | See [foundation report](P3_01_E2E_TESTING_FOUNDATION.md). | Declared Playwright harness and CI configuration added. Hosted CI run, coverage baseline and dependency triage remain pending. | Local unit/integration, browser, typecheck and build evidence in report; clean hosted CI run pending. | Medium |
| P3-02 | Establish report/export consistency under edits and realistic scale (R08/R09). | P1-04; approved workload and consistency requirement | Reconciliation evidence; snapshot API/forward migration if needed, or clearly approved consistency limits; recoverable failures, no partial misleading success. | Concurrent insert/update/delete across page boundaries, summary/detail equality, large pagination, logout during downloads, timeout reconciliation | Medium |
| P3-03 | Complete access/recovery hardening and browser security acceptance (R05). | P1-03/P1-04; separately authorized operator | Verified intended signup/password/redirect/session policy and recoverable legacy-factor scenario; no automatic staff approval; documented recovery owner. | Actual signup/invite, expired/reused reset, redirect rejection, account deactivation, browser cache/sign-out | Medium |
| P3-04 | Explain referenced-member deletion without losing history (R12). | Approved retention policy | Safe error directing archival when attendance/Giving references block deletion; audit remains intact and unrelated network errors remain distinguishable. | Referenced and unreferenced member deletion; archive preservation; authorization and transaction regression | Small |

### Priority 4 — Enhancements

| Task | Description / justification | Dependencies | Expected deliverables / acceptance criteria | Required tests | Complexity |
| --- | --- | --- | --- | --- | --- |
| P4-01 | Finish rendered accessibility, responsive and PDF acceptance before optional polish. | Stable release candidate/P1-04 | Current full-route evidence at 1440/1280/768/390/360, keyboard/assistive-technology and two supported browsers, inspected representative PDFs; measurable defects fixed under separate approval. | Navigation/dialog/focus/tooltips/reduced motion, touch targets/overflow, long and Unicode PDF content | Medium |
| P4-02 | Optimize only measured bottlenecks and targeted contract debt (R13/R14). | P3-02 measurements | Budget/profile evidence; bounded full-directory/report reads or heavy secondary imports improved only where demonstrated; route-map/tooling docs synchronized. | Before/after latency/payload, all relevant result counts and financial sums, contract/error regressions | Medium |

## 13. Decisions Requiring Project Manager Approval

1. Accept this working-tree audit as the current baseline and approve P1-01/P1-02 separately from feature development. The report does not authorize code changes, commits or release.
2. Identify/authorize an isolated staging project, frontend URL, fictional test identities and operator; retain production HOLD. Approve actual staging mutations only as a separate scoped verification task.
3. Confirm initial access remains administrator-only, including finance/export/restore/erase, or approve a new scoped permission model. Treasurer/Fellowship Leader access would expand the original scope and requires database enforcement, not hidden UI controls.
4. Approve data collection/retention, deletion versus archival, backup encryption/custody, recovery operator and full provider/Auth/audit recovery responsibilities. Set supported workload and acceptable recovery lock duration.
5. Retain or explicitly revise the already-approved password-only policy; authorize operator recovery/legacy-factor work only after confirming the actual affected account/environment. Do not change Auth settings from this assessment.
6. Confirm delivery order after foundational work: public intake, administrator lifecycle, connected attendance correction history, and whether content editing belongs in the first release. Do not reinterpret primary Groups as approved fellowship management.
7. Approve a source/release baseline and decide when staging evidence is sufficient for independent production authorization. Historical SQL installation approval does not approve a frontend deployment or destructive production test.

Assessment ends here. Only this report was intentionally added as a deliverable. Existing implementation, SQL, dependencies, environment and remote resources were not changed. Await PM review and authorization before implementing recommendations.
