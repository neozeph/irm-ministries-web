# P1-02 — Reviewable Source Baseline

Date: November 14, 2026 (Asia/Manila). Status: **Prepared for Project Manager review; no staging or commit authorized.** Production remains **HOLD**.

## 1. Git working tree inventory

### Verified snapshot

Repository: IRM Cupang / irm-ministries-web. Branch: **dev**. HEAD: **ca7fe46b5f64ed33481d4645bdd693319e72220c** (ca7fe46, initial project commit). Only one commit is present in the inspected history. HEAD alone does not contain the working application assessed in P1-01.

| Git state at task entry | Files |
| --- | ---: |
| Modified tracked files, unstaged | 24 |
| Deleted tracked files, unstaged | 12 |
| Untracked, non-ignored files | 261 |
| Staged additions/modifications/deletions | 0 |
| Unchanged tracked files | 17 |
| Total tracked paths, including missing paths | 53 |
| Total tracked plus eligible untracked paths | 314 |
| Existing eligible files | 302 |

The exhaustive path/status/size/SHA-256 ledger in Appendix A accounts for **all 314 paths**, including every individual untracked file rather than collapsed directory labels. The entry snapshot precedes creation of this report. This report adds exactly one further untracked file: docs/reports/P1_02_SOURCE_BASELINE.md. Expected final eligible totals are 315 paths / 303 existing files / 262 untracked files if no outside edits occur.

Status legend: M = tracked modification; D = tracked deletion; ?? = untracked (shown as ?? in Appendix A); T = tracked unchanged. The index has no staged diff. SHA-256 of the exact bytes emitted by Git's ls-files --stage -z at entry is **d74e49532bef1d403a59e7467b9fd2db9d0cd333aa1d79040ff798a4cde9ec65**. This is an index listing fingerprint, not a commit identifier or a file-content tree hash.

All hashes in this report are SHA-256 of **raw working-tree file bytes**, including local line endings. Git core.autocrlf is true on this Windows checkout; a later staged/checked-out LF-normalized blob can legitimately have a different byte hash. Preserve and review that distinction before declaring migration drift. Nothing was staged to normalize line endings.

### Existing deletions

These were already deleted when P1-02 began; they were not restored or deleted by this task:

- src/components/EmptyState.tsx
- src/components/ui/Button.tsx
- src/components/ui/Notice.tsx
- src/components/ui/PageHeader.tsx
- src/components/ui/TextField.tsx
- src/lib/supabase.ts
- src/pages/admin/AttendanceManagement.tsx
- src/pages/admin/Dashboard.tsx
- src/pages/admin/Giving.tsx
- src/pages/admin/Members.tsx
- src/pages/admin/Reports.tsx
- src/pages/admin/Settings.tsx

Current equivalents are in src/ui/, src/services/supabase.ts, thin src/pages/ route boundaries and src/features/. These are functional relocation/replacement observations, not Git rename certification: new counterparts remain untracked. A future reviewed baseline must include both existing deletions and their replacements together; copying only HEAD or only a tracked diff loses the implemented application.

### Evidence collection and preservation

Read-only commands included Git status with all untracked files, tracked/untracked/ignored listings, staged diff listing, history, ignore checks, config inspection, and raw-byte file hashing. Source, specs, migrations and deployment records were inspected without executing SQL. A Python executable was unavailable; the inventory/hash scan was completed using installed Node instead. No dependency was installed to do this.

No reset, clean, stash, checkout, staging, commit, amend, migration, build, test, environment edit, remote connection or deployment was performed in P1-02. P1-01 results are cited as prior evidence, not represented as freshly rerun. The only intentional file write in this task is this report. Final preservation verification is recorded in section 9.

## 2. Application source inventory

### Baseline inclusion proposal

The following are source-baseline **candidates for later PM review**, not an instruction or authorization to stage them. Appendix A supplies every exact path and hash, including unchanged assets.

| Area | Existing eligible files | Role and baseline handling |
| --- | ---: | --- |
| Root files | 11 | .env.example, .gitignore, README.md, index.html, package.json, package-lock.json, postcss.config.js, tailwind.config.js, tsconfig.json, vite.config.ts and vitest.config.ts. Preserve manifests/config and safe placeholder template. |
| src/ | 204 | Runtime source, shared UI/styles, domain/demo adapters, generated DB contract, 61 test files and test helpers/fixtures. Include required source and test support together. |
| public/ | 13 | Church identity/photos, local font assets/source CSS and licenses. worship.jpg is untracked; original image/font files remain tracked. Preserve approved identity assets and licenses. |
| supabase/ | 14 | config.toml, ten migrations and three operator SQL templates. Configuration is source, not a credential cache. Operator scripts require separate execution approval. |
| scripts/ | 2 | Local backup benchmark and Revision IV browser verification script; retain as evidence/support source, document prerequisites and do not execute during baseline inventory. |
| docs/ | 58 | Existing specifications, operating instructions, historical deliveries, screenshots/JSON/fixture HTML, audit and P1-01 report. Keep history but resolve authority through section 4. |

The 204 src files comprise runtime plus test/demo support, not 204 production screens. Eight feature folders exist: attendance (22 files), auth (10), dashboard (10), giving (10), groups (2), members (24), reports (11) and settings (6). Remaining source is application providers, components, hooks, layouts, pages, services, styles, shared types/UI/utilities and test infrastructure.

### Live route and data ownership

| Route/surface | Entry and implementation | Actual data mode |
| --- | --- | --- |
| / | pages/Home.tsx, public section/layout components and content/publicContent.ts | Static approved public content; no CMS dependency. |
| /attendance | pages/Attendance.tsx | Explicit fictional preview; no attendance submission. |
| /admin/login, /admin/setup, /admin/forgot-password, /admin/reset-password | pages boundaries, features/auth and services/apiAuth.ts | Supabase Auth integration; no public signup UI. |
| /admin | pages/Dashboard.tsx → features/dashboard/ChurchDashboard.tsx | services/apiAnalytics.ts, dashboard RPC and visitor-registration enrichment. |
| /admin/members, /admin/members/:memberId | pages/Members.tsx → MembersPage with source=supabase | apiMembers, forms/profile modal and revision-aware mutations. |
| /admin/groups | pages/Groups.tsx → GroupsPage | Read-only view of authorized primary member categories; not fellowship CRUD. |
| /admin/attendance, /admin/attendance/:serviceId | AdminAttendance/AdminServiceAttendance boundaries → AttendancePage/ServiceAttendancePage | apiAttendance, Services/member presence tables. |
| /admin/giving | pages/Giving.tsx → GivingPage | apiGiving receipt register. |
| /admin/reports | pages/Reports.tsx → ChurchReportsPage | Analytics RPC plus paged report enrichment and exports. |
| /admin/settings | pages/Settings.tsx → SettingsPage | apiSettings profile/backup/restore/erase contracts. |

App.tsx places the private subtree behind AdminGuard and AdminLayout. Shared asynchronous/cache behavior is in services/queryClient.ts and app/AppProviders.tsx; connected requests live in services/, shared controls in ui/, and domain UI/hooks/types in features/.

Legacy DashboardPage/MemberDashboard, ReportsPage/MembershipReportsPage, AttendanceDemoPage, GivingDemoPage, demo stores/repositories and mocks/fixtures/churchDemo.ts still support isolated workflows/tests. Preserve them in the source baseline until a separately approved usage review; their presence does not mean the live route uses mock data. No user-management or public-content editor route exists.

Generated database declarations **must be retained**: src/types/database.generated.ts is generated contract source used by the typed client. package-lock.json is also generated but belongs in a reproducible source baseline. “Generated” does not automatically mean “ignore.”

## 3. Migration manifest and hashes

All ten files were included in the local byte-hash inventory and inspected for schema/function/policy purpose and ordering. Full 14-digit timestamps are unique and sort deterministically. The repeated short 001/002 suffixes on different dates are not duplicate migration versions. The sequence is two November 10 foundations, seven November 11 additions and one November 12 replacement RPC. Tests load the chain in filename order into disposable PGlite (prior P1-01 verification).

Every migration is currently **untracked**. Every recorded deployment status below is a **historical documentation claim**, not fresh remote evidence. There is no permission in this task to query the target, replay SQL or regenerate hosted types. Treat reported applied SQL as immutable; any future correction requires review of a forward migration.

| Version | Filename (under supabase/migrations/) | SHA-256, raw local bytes | Purpose | Recorded deployment status / evidence | Remote verification still required |
| --- | --- | --- | --- | --- | --- |
| 20261110000100 | 20261110000100_member_foundation.sql | 1a137159649df0cab63d3c9f03d7cad9164e1548a543cfd71a6b612c0e9b9b95 | Profiles, five primary categories, Members, append-only audits, active-admin RLS and original MFA enforcement. | Reported applied: docs/setup/SUPABASE.md, Hosted migration verification; docs/ADMIN_ACCESS.md. | Yes: current remote catalog/history/SQL parity; none queried here. |
| 20261110000200 | 20261110000200_password_only_admin.sql | ba18f8378914e5e1a04f8b151551c490a0256880c369175080e26628ebedfb0c | Owner-approved password-only active-admin helper; removes mandatory aal2. | Reported applied: docs/REQUIREMENTS.md owner-policy update; docs/testing/strategy.md latest-policy verification. | Yes: current remote catalog/history/SQL parity; none queried here. |
| 20261111000100 | 20261111000100_member_management.sql | 3d04e035a429cc52ca06eefedba3106f93d7fa4334fa355f73fb62a34bc2e5c6 | Member contacts/address/statuses and revision-aware audited member deletion. | Reported applied: docs/sprints/workspace-refinement.md. | Yes: current remote catalog/history/SQL parity; none queried here. |
| 20261111000200 | 20261111000200_service_attendance.sql | 1c64991191f0c57ae4c8559131e0820465a1479a062d7e6dd2b4092d39833514 | Services and member presence, uniqueness/FKs, RLS and immutable attendance identity. | Reported applied: docs/sprints/service-attendance.md. | Yes: current remote catalog/history/SQL parity; none queried here. |
| 20261111000300 | 20261111000300_giving_records.sql | 9521cfbdc0a4083823410fafafe2294c6fb5613373f3859e7fecc7ed6273bd3b | Receipt register, mobile validation, Giving validation/audits, save/delete/list/options and profile name RPC. | Reported applied: docs/sprints/giving-records.md. | Yes: current remote catalog/history/SQL parity; none queried here. |
| 20261111000400 | 20261111000400_admin_listing_pages.sql | fc5d740a5192a695a1ab69b2bc841f1ff0a88196da0bc64a331a92b1da20e19d | Server-paged member and service listings with aggregates. | Reported applied: docs/sprints/giving-records.md. | Yes: current remote catalog/history/SQL parity; none queried here. |
| 20261111000500 | 20261111000500_reporting_settings.sql | 00d3bc03b18c1865f836d41b7be1acc14ce734fb578e611c8589d7363afcdfd6 | Giving methods and legacy/v2 saves, church settings, analytics and extended audit actions. | Reported applied: docs/setup/REVISION_II_DEPLOYMENT.md authorized execution section; recorded hash matches local bytes. | Yes: current remote catalog/history/SQL parity; none queried here. |
| 20261111000600 | 20261111000600_backup_restore.sql | 94d153608cd0197c816a0fc85acf5ff0e6d10cb1ac6f8d67e55e31ee9412230a | Validated application backup/preview, transactional merge restore and confirmed erase. | Reported applied: same Revision II execution record; recorded hash matches local bytes. | Yes: current remote catalog/history/SQL parity; none queried here. |
| 20261111000700 | 20261111000700_filtered_exports.sql | b46fc4e4296180c6c0c8cd33e56cd907995981ba25a2675b820d5d98c901158d | Filtered/batched/audited member, Giving and attendance exports. | Reported applied: same Revision II execution record; recorded hash matches local bytes. | Yes: current remote catalog/history/SQL parity; none queried here. |
| 20261112000800 | 20261112000800_dashboard_refinements.sql | 4313bbb2e42ef85084afa427eedaa0117b2a89b8b2c19f05db52ab7eaeda9700 | Revised dashboard RPC: recent statuses, latest Sunday and six-month giving series. | Reported applied: docs/sprints/revision-iii.md authorized follow-up; recorded hash matches local bytes. | Yes: current remote catalog/history/SQL parity; none queried here. |

Local 005–008 hashes match the exact hashes recorded in the authorized execution reports. No separate recorded applied-byte hash for the first six files was identified in the reviewed execution summaries; this report establishes their current local hashes, not retrospective proof of remote bytes. Actual hosted migration history, definitions and generated-type parity need independently authorized verification.

SQL 003 includes normalization of compatible existing contact formatting; 005 initializes church settings and adds nullable giving method; 006 installs privileged restore/erase definitions. “Additive release” is not a claim that every statement is data-neutral. Nothing was applied or replayed here.

Operator scripts are inventoried separately in Appendix A: provision_first_admin.sql is a privileged placeholder bootstrap template; revision_ii_audit_preflight.sql and revision_iii_dashboard_verify.sql are read-only verification preparations. Keeping a script in the baseline does not authorize running it. Applying 006 historically did not itself invoke restore or erase, according to the execution record.

## 4. Documentation authority index

### Proposed precedence, pending PM acceptance

This index identifies scope-specific authority; it does not rewrite any document or retroactively approve a proposal.

1. **Current explicit owner/PM directions and restrictions**, including this task, acceptance of P1-01 and production HOLD, override historical instructions. Session acceptance of P1-01 is authoritative even though its unchanged report still says awaiting PM review.
2. **Product boundaries and explicit decision updates** govern intent: PROJECT's administrator-only/no-member-account/single-primary-category scope remains relevant. Later owner-approved password-only and field/status/export decisions supersede earlier alternatives.
3. **Latest applicable feature acceptance contracts and explicit addenda** govern intended behavior. A later narrow revision supersedes only the overlapping requirements, not every clause of an older specification.
4. **Exact working-tree implementation and hashes** establish what is locally present. SQL/types/tests are implementation evidence, not permission to change approved policy.
5. **Execution reports and test reports** establish what was reported at that time with their stated limits. Reported hosted operations require current remote verification when relevant to release.
6. **Historical prototype/proposal sections** remain historical context. Age alone does not prove approval or supersession; contradictions without an explicit decision remain PM questions.

### Authority by subject

| Subject | Current decision/contract sources | Historical or conflicting material and resolution |
| --- | --- | --- |
| Original product scope | docs/PROJECT.md objectives/users/exclusions; REQUIREMENTS explicit later updates | PROJECT's frontend-only/current-status and unused-client statements are obsolete. Preserve exclusions unless PM expands scope: no fellowship management, multiple staff roles or member portal. |
| Working implementation baseline | Appendix A plus PROJECT_CURRENT_STATE_AUDIT.md, qualified by accepted P1-01 | Audit 279-pass/1-fail is historical. P1-01 records the subsequent 280/280 green suite. This report does not alter the audit. |
| Current verification result | docs/reports/P1_01_GREEN_VERIFICATION_BASELINE.md; PM acceptance in this session | Older sprint totals (27, 106, 234, 241, 251, 272, 280) apply to their own snapshots. P1-02 has not rerun tests. |
| Architecture | docs/ARCHITECTURE.md adopted feature/query/form/service workflow; actual pages/features/services | Older architecture diagrams list demo Giving, read-only Settings, fixed AdminHeader and prior Dashboard/Reports choices. Live route map in section 2 identifies current implementation. |
| Admin authorization/MFA | Current-owner-policy sections in ADMIN_ACCESS, SECURITY, REQUIREMENTS and SUPABASE; 20261110000200 implementation | Earlier mandatory aal2/TOTP acceptance and onboarding procedures are superseded by explicit password-only decision. Preserve active-profile/RLS approval boundary. No role-specific finance restrictions implemented. |
| Recovery | specifications/admin/password-recovery.spec.md, services/apiAuth.ts; setup/MFA_RECOVERY.md latest verification | Latest recovery note says owner reports factors removed; not independently inspected. Fresh recovery request reportedly hit 429. Earlier “factor still must be removed” clauses are not current verified account state. Delivery/password update and retained access remain unverified. Do not repeat that state as known either way. |
| Members | members-integration.spec.md, workspace-refinement.spec.md, member-details.spec.md, later profile/refinement deliveries | members.spec.md and members-sprint-1.spec.md describe historical placeholders/in-memory prototype. Later optional contacts/statuses/deletion and modal viewing supersede narrower UI. |
| Groups | ui-system.spec.md plus member/category rules and Group cards update in DESIGN | Five primary categories are not separate fellowships. No leader ownership or fellowship schema approval inferred. |
| Connected attendance | service-attendance.spec.md and later member-attendance-refinement delivery/DESIGN update | attendance.spec.md, attendance-sprint-2.spec.md and modal-forms.spec.md include legacy session/review/correction prototypes, not current connected correction-history capability. |
| Giving | giving-records.spec.md, revision-ii.spec.md method/legacy compatibility and giving-navigation-refinement delivery | giving.spec.md prototype/fund model is historical. Current UI creates date-only receipts; optional service links remain a compatibility contract. No payment/ledger scope inferred. |
| Dashboard/Reports | revision-ii.spec.md, revision-iii delivery, revision-iv.spec.md and reports-export-refinement delivery | dashboard.spec.md/reports.spec.md and membership-overview.spec.md contain earlier data models. Current Dashboard latest-Sunday contract comes from 008; Revision IV visitors are current visitor-status registrations, not check-ins. Latest report delivery removes attendee names from monthly PDF and enriches weekly/ranking data. Delivery claims are evidence, not new approval independently granted by this index. |
| Settings | revision-ii.spec.md profile/revision/backup/restore/erase contract and accepted P1-01 | settings.spec.md is the read-only prototype. Neither specification prescribes exact Pastor/Resident Pastor copy; P1-01 preserves existing Resident Pastor and verifies exact accessible label. |
| UI and design | docs/DESIGN.md latest per-surface updates; shell/ui-system/workspace/revision-iv specs | Older fixed-header, disabled controls, standalone member page and chart designs are superseded where later updates explicitly apply. Ignored tooling sidecars are not product authority. |
| Database schema | Ten migrations and generated DB types for local contract; DATABASE for intent | DATABASE's proposed-schema and outdated deployment notes are not an installed-schema inventory. SQL existence is not hosted deployment proof. |
| 005–007 deployment | setup/REVISION_II_DEPLOYMENT.md authorized execution section | Earlier “not applied” or candidate commands in REQUIREMENTS/ARCHITECTURE/readiness docs are historical and must not be replayed. Broader release HOLD persists. |
| 008 deployment | sprints/revision-iii.md authorized follow-up and hash | Same file's earlier “apply to staging” paragraph is historical preparation, not a pending-action instruction. |
| Release/staging gates | setup/REVISION_II_STAGING_VERIFICATION.md, READINESS_REVIEW, BLOCKER_RESOLUTION_REPORT and release restrictions | Staging checklist is prepared, not executed. Historical production reference is not staging. Earlier narrow SQL approval does not authorize frontend deployment/destructive testing. |
| Testing and setup | package.json/lock, testing/strategy.md, README command sections and P1-01 | README retains prototype/in-memory Members and recovery-deferred text; testing strategy contains historical counts. No lint/coverage/browser certification follows from those sections. |

### Historical delivery and evidence inventory

All individual documents are named and hashed in Appendix A. docs/sprints/ contains 13 historical delivery reports spanning membership overview, modal forms, workspace/UI refinement, service attendance, Giving, revisions II–IV, member profile/attendance and Giving/report refinements. They preserve delivered behavior, stated tests and verification limits, rather than acting as a single approved roadmap.

docs/testing/revision-iv contains five viewport screenshots, empty/tooltip screenshots, browser-results.json and fixture.html. These are retained fictional fixture evidence, not temporary credential exports and not signed-in hosted acceptance. The fixture and src/test/visual/RevisionIVFixture.tsx are test-support source. Later removed transient browser fixtures cannot be reproduced solely from screenshots.

Documentation reconciliation remains proposed: a future authorized edit should separate “current decision/contract” from chronological history, link the applied-migration execution sections prominently, and record PM approvals. No canonical specs, historical reports or README were changed here.

## 5. Generated and ignored file inventory

### Observed ignored roots/files

The following are the complete collapsed ignored entries returned by Git at entry. Directory entries intentionally summarize their recursive contents; those contents are outside the eligible source snapshot and were not read for secret values or inventoried file-by-file.

| Observed path | Classification / required handling |
| --- | --- |
| .agents/ | Local skills and tooling, including bundled executables; keep excluded. |
| .claude/ | Local agent settings/tools; keep excluded. |
| .codex/ | Local hooks/settings; may contain operational metadata; keep excluded. |
| .env.local | Local credentials/configuration; keep excluded; values were not read or printed. |
| .impeccable/ | Local design artifacts, screenshots/config and sidecar state; keep excluded. |
| .opencode/ | Local agent tooling/config; keep excluded. |
| dist/ | Generated frontend build, potentially embeds configured publishable variables; exclude from source. Do not distribute as a substitute for reviewed source. |
| node_modules/ | Installed dependencies; reproduce from lockfile, keep excluded. |
| supabase/.temp/ | CLI cache/project-link metadata; keep excluded; never copy it as staging setup. |
| tsconfig.tsbuildinfo | Generated TypeScript build cache; keep excluded. |

.git/ is repository metadata, not an application or eligible untracked source directory. Do not copy credential helpers, hooks or configuration indiscriminately into a source artifact. No Git remotes or credential-bearing Git configuration values were printed.

.gitignore additionally excludes .env/.env.*, .aws/, coverage/, *.tsbuildinfo, Supabase branches, .vercel/, editor state, logs and OS files; .env.example is explicitly retained. These are **rules**, not evidence that every matching path currently exists. No ignored sensitive/generated path in the checked set is tracked. git ls-files --stage for .env.local/.aws/.codex/.agents/node_modules/dist returned no entries. Existing ignored status was confirmed through Git ignore checks.

An empty root directory named **vitest.config.t/** also exists. It is not vitest.config.ts, contains no files and therefore does not appear in Git's file inventory or affect the Vite/Vitest config. Treat it as an unexplained empty local artifact; it was not removed. Git does not preserve empty directories.

Generated-but-required inputs: package-lock.json and src/types/database.generated.ts should be reviewed and retained. Retained screenshot/JSON evidence and local font CSS/licenses are also intentional candidates, despite being produced by tooling. Temporary traces, backups, session captures, real exports and local tool caches must not be added later merely because they help reproduce one developer's session.

## 6. Sensitive file handling assessment

### Verified checks and results

- .env.example contains URL/publishable-key **placeholders**, not real project values. It is tracked and intentionally safe to distribute.
- .env.local is ignored and untracked. Its contents were not opened, included, hashed into this public manifest or copied.
- All **302 existing eligible files** were hashed in memory. A bounded content scan of files without NUL bytes checked for PEM private-key headers, modern Supabase secret-key shapes, common GitHub tokens, AWS access-key shapes, JWT-shaped tokens and credential-bearing HTTP/Postgres URLs. **Zero matches** were found. No matched strings or secret values were emitted.
- The source scan covered current tracked and non-ignored untracked files (including docs, templates, lockfile and migrations), not just HEAD. Deleted files have no working-tree content to scan.
- Browser integration references only named URL/publishable environment variables. Provisioning SQL uses explicit Auth UUID/display-name placeholders and no embedded password/token.
- setup/MFA_RECOVERY.md contains an account email identifier; deployment docs contain a project reference and operational history. These are personal/operational identifiers, not application secret keys. They were not duplicated into this report. PM should decide repository audience/redaction before publishing these documents outside the approved team.
- Public photos/identity assets and historical screenshots are baseline candidates; publication rights/privacy approval are not established by a byte hash or token-pattern scan.

### Limits and review requirement

This is not an exhaustive secret scanner, entropy analysis or full Git-history/ignored-file security audit. NUL-containing binaries, ignored env/tool caches and provider/hosting state were not credential-scanned. Ordinary passwords, uncommon token formats, personal data or secrets in images can escape pattern checks. No claim is made that all historical blobs or artifacts are secret-free. The repository has one inspected commit; this task scanned current eligible contents, not every historical blob.

The evidence supports **no detected high-confidence credential pattern in the current eligible textual files**, safe non-disclosure during this task, and correct exclusions for the inspected sensitive paths. Before any later staging/commit/publication, independently review the exact candidate diff plus untracked additions using approved secret-scanning tooling and privacy review. Do not expose tokens in reports or retrieve broad provider secrets to prove absence. Findings, if any, should be reported by path/rule without copying values.

## 7. Reproducibility assessment

### What is reproducible now

A complete copy of the **302 existing files listed in Appendix A**, preserving relative paths and the 12 absent legacy paths, represents the eligible source snapshot before this report. The complete file ledger allows a reviewer to verify raw bytes. A later approved commit or source artifact must carry these inputs and exclusions together. No such artifact/commit was created here.

Observed runtime: **Node v24.21.0, npm 11.19.0** on Windows PowerShell. package.json requires Node >=24 <25. package-lock.json uses lockfile version **3**. Root lockfile dependency/devDependency ranges match package.json exactly (zero root-manifest mismatches); this does not prove a fresh install or every installed package's integrity.

Reproduction steps for a **separate, approved clean review copy**, not commands executed in P1-02:

~~~powershell
node --version
npm.cmd --version
npm.cmd ci
npm.cmd test -- --maxWorkers=2
npm.cmd run typecheck
npm.cmd run build
npm.cmd run dev -- --host 127.0.0.1
~~~

Use the complete reviewed working-tree source, not the initial HEAD commit. npm ci requires registry access and installs from the lockfile; no install or dependency change was performed in this task. Preserve existing local env files; never overwrite or copy production configuration into a review/staging environment. Local unit/component/PGlite tests should need no real Supabase credentials. The public homepage can render without connected configuration because Supabase client initialization is lazy.

Connected administrator workflows require a separately approved Supabase target with the matching schema, project URL/publishable key, intended Auth redirects/policy and test identities. Configure privately from .env.example on that target; the template alone does not establish a safe environment. Do not copy .env.local or supabase/.temp/ to make staging “work.” This task provides no authorization to apply SQL, provision users or alter Auth. Local TOML does not certify hosted configuration.

### Prior verification and present limits

Accepted P1-01 recorded 4/4 focused Settings tests, **280/280 tests across 61 files with no skips**, successful typecheck and production build. Its report and the Settings test source are hashed in Appendix A. Its exact-label fix asserts the whole saved profile/revision, one call and success feedback. These results are prior task evidence from the current session; no tests or build were rerun here because no implementation change was made.

The earlier audit's 279/280 result remains valid historical evidence of the pre-P1-01 failure. P1-01 acceptance does not resolve other audit findings or authorize production.

Known reproduction limits:

- No committed/reviewed source revision contains these 261 initial untracked files; HEAD-only checkout cannot reproduce the result.
- No fresh npm ci or clean-machine reproduction was performed; current node_modules and prior results alone cannot prove that.
- scripts/verify-revision-iv-browser.mjs imports Playwright from a Windows TEMP path and requires installed Edge plus a running local fixture. It is not declared clean-checkout E2E infrastructure.
- Retained browser screenshots are fictional/local fixture evidence, not current signed-user hosted acceptance; transient later fixtures are absent.
- No lint script/config, generated coverage measurement or CI release workflow was found in the eligible file set.
- No approved staging mapping, verified remote schema/type comparison, hosted recovery capacity or deployment/rollback acceptance was established.
- Full-build byte equality across OS/line-ending/toolchain changes is not claimed. Preserve raw-byte hash versus Git-normalized blob distinctions.

## 8. Remaining blockers

| Blocker | Evidence and required resolution |
| --- | --- |
| No immutable review baseline yet | Most implementation is untracked; the current task deliberately forbids staging/commits. PM must review this manifest and authorize the next source-freeze action. |
| No independent clean-copy reproduction | P1-01 passed in the existing environment. Approve an isolated copy/checkout and lockfile install/checks before claiming clean-machine reproducibility. |
| Remote migration/type parity unverified now | All ten are reported applied, 005–008 local hashes match recorded hashes; no fresh remote check. Authorize a clearly identified target separately. |
| Conflicting current/historical docs | Prototype/MFA-required/unapplied-migration/recovery statements persist. Accept or amend this authority proposal before an authorized doc consolidation. |
| Sensitive-document audience undecided | Account identifier and operational project history remain in existing recovery/deployment docs. PM privacy/distribution review needed; no silent redaction here. |
| Staging and release gates still open | No isolated staging approval/certification, provider recovery/custody/privacy sign-off or scoped-authority decision. Production remains HOLD. |
| Browser/E2E tooling not self-contained | TEMP-path Playwright and removed fixtures prevent reliable clean-copy replay of all prior visual claims. Propose dedicated tooling only under a separate task. |

## 9. Recommended next actions and preservation verification

1. PM reviews Appendix A, the migration hashes and scope-specific documentation hierarchy; accepts this report as a review inventory, not as a completed commit or deployment.
2. Separately approve a candidate source-freeze procedure that includes untracked source, existing deletions, tests, assets/licenses, generated DB declarations and lockfile while preserving exclusions. Review private/operational documentation before selecting distribution scope.
3. Authorize clean-copy reproduction and, if desired, current secret-scanning tooling. Record exact source identifier, Node/npm, install/check output and normalized-versus-local hash handling. Do not run these steps against the current working tree without the intended authorization.
4. Approve narrowly scoped documentation reconciliation; preserve historical records and explicit owner decisions.
5. Designate an isolated staging target and identity/permission/recovery verification scope separately. Security remediation and remote operations remain subsequent PM-controlled tasks.

Final verification: the post-write read-only comparison checked all **314 pre-existing eligible paths**, including the SHA-256 of **302 existing files** and the continued absence of **12 previously deleted files**. No pre-existing path or content changed. HEAD, branch, index-listing fingerprint, original porcelain statuses and collapsed ignored listing are unchanged. The sole new eligible path is **docs/reports/P1_02_SOURCE_BASELINE.md**. Ignored contents were not recursively hashed; no operation in this task intentionally wrote to those paths. The subsequent report-only finalization does not alter any pre-existing path.

No staging, commit, code/config/migration edits, dependency changes, remote operations or deployment are authorized by this report. Stop for PM review.

## Appendix A. Exhaustive eligible-file ledger

Entry snapshot only: 53 tracked paths plus 261 non-ignored untracked files. All 302 existing files have a raw-byte hash; 12 pre-existing deletions are explicitly marked. This report is excluded from its own ledger to avoid recursive self-hashing. Ignored roots and the empty local directory are covered in section 5.

| Git status | Relative path | Bytes | SHA-256 of working-tree bytes / absent state |
| --- | --- | ---: | --- |
| T | .env.example | 385 | 8707bf3a1c651d375424d6d87df9d7898b6760cf3e3af2f2f7f08906a890b06a |
| T | .gitignore | 607 | 984f806107140baae7b8c2d1c1ef9e9c2ae05594b78204f7855bcd27d255e194 |
| M | README.md | 10407 | 67203678245c60a233a8176e0848ebab6859a2032ce982ac57b0b103bb1b044d |
| M | docs/ADMIN_ACCESS.md | 20233 | 478514f5f57240900fd9e93efff0940c719364eb05d1c4e228b8275349ccc28b |
| M | docs/ARCHITECTURE.md | 12259 | 9117d18d25ae2d198b45013c7154eff21c1f8a4ac797795e2501daf466d991d2 |
| M | docs/DATABASE.md | 13111 | ed74caf2224af04f1a1a26cc070ce0294013f51a630209108400ccd876bcb3f1 |
| M | docs/DESIGN.md | 19466 | fb948c08184b447170b993a927cb95e559de24677aaed429f29a9c3698be1c54 |
| T | docs/PROJECT.md | 4194 | ca535f0eec93249933706c849492832a7083b5ebdbd998d5ac7c8f8eddb1740e |
| M | docs/REQUIREMENTS.md | 16093 | b6e62419d5941f9e0f2f28a49d201184df641d50a417edc033cdbebb342586e9 |
| M | docs/SECURITY.md | 11384 | 3278410ef327d0e83ae77231d2d5efbffbb3cd6de302347138cc5afff298a61c |
| ?? | docs/reports/P1_01_GREEN_VERIFICATION_BASELINE.md | 4441 | 8092d8e41f147d50a3608a0c99ff7e9b689bc106465535363236231de7b01d28 |
| ?? | docs/reports/PROJECT_CURRENT_STATE_AUDIT.md | 46970 | 6f43def7f9b31b479d65a873ea56c181bff88663e3f70dbc016a4690d5e23079 |
| ?? | docs/setup/MFA_RECOVERY.md | 5323 | 11a53c1fabaa5d5c663ab372b585ed4fe15d0533b6c73de42eeb8a4cfde562f9 |
| ?? | docs/setup/REVISION_II_BLOCKER_RESOLUTION_REPORT.md | 17854 | 253564b3d1e5e5c68e6ac88860c4b6d8d7ce636a3cbd47f5dfd05e8bebaba265 |
| ?? | docs/setup/REVISION_II_DEPLOYMENT.md | 9681 | 201d20059fa6943a67f76ff2da879553fbbe688b2f66f007cfe6876e769d841f |
| ?? | docs/setup/REVISION_II_READINESS_REVIEW.md | 18959 | 454f83445b619ff61b5fb1e8f39993b13872e5467108ecfb3f5dabb990c1e049 |
| ?? | docs/setup/REVISION_II_STAGING_VERIFICATION.md | 23064 | d273a8ef630710e00ca7cf682c54befef8545d0c60c108c71385838f9958b27c |
| ?? | docs/setup/SUPABASE.md | 8185 | c529ffdadbedbe1da57974a835c593d024ae18a772447e9efd0d045d6ad55ef9 |
| ?? | docs/specifications/admin/attendance-sprint-2.spec.md | 3065 | 14e185c536cebad4e8295e13e819f63a5c68bca2e000c2b547dfd474587dc990 |
| ?? | docs/specifications/admin/attendance.spec.md | 2942 | 6971dd546b290631c45d3b929e4558e65751288181887384c57ec88746f68262 |
| ?? | docs/specifications/admin/dashboard.spec.md | 3978 | fe8538ec3af819e41ad765e57eb10876d06ebee22f5006cb80e7fb72b87f038a |
| ?? | docs/specifications/admin/giving-records.spec.md | 3717 | 5bf236b0a58f4533f1f4c64cf7e65a13bf5dd8c4a178f1c3a72e4f5df03caa5f |
| ?? | docs/specifications/admin/giving.spec.md | 2703 | abb54de2165d9eeeeba55c8847f87a64e1326c50b96146f8f53610d574db3007 |
| ?? | docs/specifications/admin/member-details.spec.md | 2431 | f7065f2d92154cd52d97cbe3884996b010d35d89f6edc65225f79fe51bf2e3ef |
| ?? | docs/specifications/admin/members-integration.spec.md | 2310 | c8d2cdacafd94737022f7bb706e67ad6d0eafa83cd3ece71080e05a7b0483a81 |
| ?? | docs/specifications/admin/members-sprint-1.spec.md | 2556 | f6f3022d3cb827c6c01c47694ff1bf8f66fcfe154dd190e79b4675c76ea8d786 |
| ?? | docs/specifications/admin/members.spec.md | 2734 | af674ccabdd80ffcf2a2f011fb98cb7e90dd2114288ab3755e2ed2bb78cb817e |
| ?? | docs/specifications/admin/membership-overview.spec.md | 2408 | 1a88ff83fa207f0ec3714f87d488f16f25fca82862dd7eca5f4a806917f8d5a1 |
| ?? | docs/specifications/admin/modal-forms.spec.md | 1989 | 07d8cb702fd5e4f645bf9e553778509be34b0dd071b558d7e4248b93b7a6454d |
| ?? | docs/specifications/admin/password-recovery.spec.md | 3976 | cc34ffada8cc5ce05d541e9f6aeaa918c2f3495ca1905a800aeb68cfdf1041a7 |
| ?? | docs/specifications/admin/reports.spec.md | 3799 | ae167d9117ff9e4ec3f7973af396e246ec62cc0dc5e798485e2abc5e77a80e11 |
| ?? | docs/specifications/admin/revision-ii.spec.md | 5732 | 61b076e2428648e392563a306aee8c3c3e37670cf5c47e7381ff65bdbf5452e5 |
| ?? | docs/specifications/admin/revision-iv.spec.md | 1112 | 16ff7a9f72c0117108c0fa8edccb95ed3c1b0708d0a259677d99e117a33b77f8 |
| ?? | docs/specifications/admin/service-attendance.spec.md | 4076 | bbc1529464c73ba541d3fc03ad4e41db1d9d917e87a49ae3a8fc63b82babe720 |
| ?? | docs/specifications/admin/settings.spec.md | 2512 | 386196227ebaa1f936016455997d34e46005c422c7868514e6efe5b459d76e62 |
| ?? | docs/specifications/admin/shell.spec.md | 2188 | a666b029e649537347efa9ce0a850e86e5aeef21891cae2442ef76faaffae7af |
| ?? | docs/specifications/admin/ui-system.spec.md | 2264 | 4877e764fc848fefa844ff246939a7c542d3bcddfbd5c7e53806bfeb5d951575 |
| ?? | docs/specifications/admin/workspace-refinement.spec.md | 1701 | 2740f54d242845937aecd46c403e21a52efd65d022929dd9ba4d823172c30948 |
| ?? | docs/sprints/giving-navigation-refinement.md | 1902 | be8f1efb6ea68f013c0a68b2d0cbd1f842269cd59b5a7a19888d1fdae41760f0 |
| ?? | docs/sprints/giving-records.md | 4727 | 692ca8e2e3599b66d9583f1d30d156e2a5cbb8e15e80d67e3befb0c414e56954 |
| ?? | docs/sprints/member-attendance-refinement.md | 2257 | e97204e80443ebb341a60dc9113bb90ec7e4c0edf31450ebc5cda0e903ce4d34 |
| ?? | docs/sprints/member-profile-modal.md | 1638 | 56d516e63612eecf229e9a07b71d82fd9adadda6fdf4db01438816d67ab5a6ff |
| ?? | docs/sprints/membership-overview.md | 2612 | df66c098add7d5612920f53b64c75f8862a482c570a0e44561ca43339a9727eb |
| ?? | docs/sprints/modal-forms.md | 2655 | f6d83a6cc6cedc25d1b56f1bf81071c2efa86330caf98f8c1d151cab7af922bf |
| ?? | docs/sprints/reports-export-refinement.md | 3295 | 553587d40af7bfc188a8b68240195f506ddf7049f88bad909e63e94f891eb462 |
| ?? | docs/sprints/revision-ii.md | 7174 | 5ba0e176bde4beab3ae1601a82a12e9bef95ebb0b0c3438835210adf9c41b239 |
| ?? | docs/sprints/revision-iii.md | 6657 | 3120fd3d0f8541483a39a4cb5d78c25aadca5081c60f0f83abd1dedae1e43b8a |
| ?? | docs/sprints/revision-iv.md | 8410 | 4c45246d0662e61ad3ff32230446ac5f0dd0062bca1babcbc7616eaee04dd28d |
| ?? | docs/sprints/service-attendance.md | 4488 | 15f15ba8af90cc611fec1ad9b0bfd6ee3839bccbe9781c93dfcee275c5a9a6e2 |
| ?? | docs/sprints/ui-system.md | 3862 | da77463a89cf4b1050a7b8427bcb8bbf836c8078e9dfdcd890222e5160961bc3 |
| ?? | docs/sprints/workspace-refinement.md | 3508 | f9a050c60bbcf8957c33420599df0fa211619dd3e99d1300f36f87ab557fd300 |
| ?? | docs/testing/revision-iv/1024.png | 387060 | 254bae4f08ffcdf7f851d94b05d3f95c2a0979f38dbdecdf5bbab08d4bee8a55 |
| ?? | docs/testing/revision-iv/1440.png | 516891 | 9357f00f86d52a2af4f65c2f0278c50c2664435e79b960e9a6e305a4a7fcc4ed |
| ?? | docs/testing/revision-iv/360.png | 198876 | d682378db899eca963aa65460833c9fe14f0eacc381b57ba1dad18234cf8d9a6 |
| ?? | docs/testing/revision-iv/390.png | 184981 | 8b3cf6650c01f85754e084b63b5ad4efc8613e5d920f7581651460693a86dbc9 |
| ?? | docs/testing/revision-iv/768.png | 320274 | 5675cebf6339190d02ad763ba7734fda23e253377bc6c97ca4d3e8b61349e05c |
| ?? | docs/testing/revision-iv/browser-results.json | 2456 | d97883ebd463162a0261afd815174f5834869430f97c574e2fa7d7b185bdc4b0 |
| ?? | docs/testing/revision-iv/empty-360.png | 171407 | b3246995ab0564a1eaaf459839af9f6ff21d4f192c93c31052da82fb148c1736 |
| ?? | docs/testing/revision-iv/fixture.html | 301 | 8716338af969c6f2a60cb91f07a1c9acce32442d74a5def42a16bb4d69c4c4a4 |
| ?? | docs/testing/revision-iv/tooltip-360.png | 205280 | 9134200541e3eba7371d43549d0db2ae288b1bf5546a2aff1301d06883fed526 |
| ?? | docs/testing/strategy.md | 5973 | ed90dfa37a9734373a3d3570e26d8230c12fc232a62cef3ab419e73980a1ca07 |
| M | index.html | 991 | c2319aa187b985b1a118bc13517b8830837985dbc3ea26a7b99635712ac8e0c1 |
| M | package-lock.json | 168960 | e399f3eb89b94808ffb8ccb943d71b2f56fd7e3fa424e1ff695273efdfc8c6b5 |
| M | package.json | 1267 | bce9b5d4d9e2f69b476232f18b16c9bc21cfd6d87b43035c21c78f5ebd6a4a27 |
| T | postcss.config.js | 58 | b53676807c2316d6a2df23a7e0a3498ad62e3b4f7c9091dd1b7ff8aa427bfad6 |
| T | public/fonts/DM-Sans-OFL.txt | 4482 | 9af36190332437f5ecd09974de43c1f7c77a310a996cdd8ceb25628b458840e1 |
| T | public/fonts/PT-Serif-OFL.txt | 4434 | ddf311c28ddf5a5ad9747649837346b67bed9d356789c3072bb27dbce49e514d |
| T | public/fonts/dm-sans-0.ttf | 48280 | b0ae3e89a7d3ef2b1838bb4b1ceb0b17cc3435af061eee809d76aa623ff116e9 |
| T | public/fonts/dm-sans-1.ttf | 48308 | 376427b5322148d8de1e03f263bcca4935a2d60ba71d9f94f4947ab664c711ae |
| T | public/fonts/dm-sans-2.ttf | 48280 | b79a2ea7a38f33fd96a282fadb9ce97626bb0724a44d21075859f0e50239993a |
| T | public/fonts/dm-sans-3.ttf | 48200 | 2a8e7f713ee79fbccdef3cef5c787aff47580299f7da60144961e7db2ec08211 |
| T | public/fonts/dm-sans.source.css | 940 | 79ee97520a9699b87686af32699e7847e0a941edab874d0f14248fbad1f25ded |
| T | public/fonts/pt-serif-700-0.ttf | 183172 | 86fe68d3c03f693cfeb3bfa2410273d3f688c712581d738201bf69fb832545fc |
| T | public/fonts/pt-serif-700.source.css | 207 | 545a5bac8f8f753995f5721ad26c520f6d06e4589ea7c4d65a8451cb4437e005 |
| T | public/images/church-hero.png | 2395041 | 5156349ba98cd95f2e5a6b994810837d9f5ebe4ed46f45c53de255d1754ea2ce |
| T | public/images/irm-logo.png | 48688 | 93180fd53452a5a7e0914a43c94c08adedca2a6c9168b0a689db953d08c2a3e7 |
| ?? | public/images/worship.jpg | 200940 | ee778cb2ff57b42a3c67a8df28713d81457d9e05cf6cc48534075fe28034c353 |
| T | public/irm-logo.png | 48534 | 63e5153ce8962482452149c51a9fc9b34a54c077306dc7700dc1e5720cde632e |
| ?? | scripts/verify-backup-performance.mjs | 3875 | f61169c2acfa40b630e88bd9bc3b59e74dfc0c31c19dd08f6014fe6c68ca4f9d |
| ?? | scripts/verify-revision-iv-browser.mjs | 5075 | 0d87e38da537b69eb551dfa2592305532a8c600f9fcebcb3978b93dda6e85016 |
| M | src/App.tsx | 3394 | 4fca7c69e50325d3c7c80f7f47f174c41daf017ebca4739735736c862b36c3d1 |
| ?? | src/app/AppProviders.tsx | 960 | e7ac6435b5c4548c73b1eb052b5ff3549604ead81bd977be7dafab44bf84029a |
| M | src/components/Brand.tsx | 581 | c90df88ae2d61ef22ebd692b6bec7b2915215c3df65128098f2ad76d2b1986ae |
| D | src/components/EmptyState.tsx | — | DELETED (pre-existing) |
| ?? | src/components/layout/Footer.tsx | 2360 | 558bdd743b2990aaa215a56d2892dc99fbafb4e803c19e6cef6e9b453464e1f9 |
| ?? | src/components/layout/Header.tsx | 3878 | aedbfdbccdd27165bb55950fd0ad1c76971760f8ef22829a3a420cad5d1d0469 |
| ?? | src/components/layout/MobileNavigation.tsx | 1448 | 0704babb489488b91746d1d71902989ce15642af2067e023d1c21f30ae61456c |
| ?? | src/components/sections/HeroSection.tsx | 1099 | 44dec8320cafe587a6841d12c1209a63b60731bd86f642162c1d80085592cb50 |
| ?? | src/components/sections/MissionVisionSection.tsx | 1657 | af3ba957891fc06df2baf5387046a1b41d0d16c9f93e53e654735b13ee6d30b4 |
| ?? | src/components/sections/PlanYourVisitSection.tsx | 1935 | 0911a7890e97d7fdcbdb71b22acffb80f7a90a5dee9fbd2a6f32c7170bd09d0d |
| ?? | src/components/sections/WorshipTogetherSection.tsx | 2009 | 98296a9fcbcf4f8804727542046a233c8bc00d565195fddcbd9d03b0d50d2d7d |
| D | src/components/ui/Button.tsx | — | DELETED (pre-existing) |
| D | src/components/ui/Notice.tsx | — | DELETED (pre-existing) |
| D | src/components/ui/PageHeader.tsx | — | DELETED (pre-existing) |
| D | src/components/ui/TextField.tsx | — | DELETED (pre-existing) |
| M | src/components/workspace/RecordsPanel.tsx | 1361 | 4ffac9f6e82cfcd9f7beb54f5cda14337feaf613ad0aafe553d14273ded5397d |
| M | src/components/workspace/WorkspacePage.tsx | 2007 | bc3998e029d5037577b617a5e0380926bad0d7c5e097a7bfa9675b38c8ccfa4b |
| ?? | src/content/publicContent.ts | 732 | 90044518860b1defbc7d8cc3d3123ed904b45020935d6466e3352a6a53d24432 |
| ?? | src/features/attendance/AttendanceDemoPage.test.tsx | 6239 | 810523a95bfac15ad2e544fcdbc8c0e5e905c756e6695d738415441de53fa87c |
| ?? | src/features/attendance/AttendanceDemoPage.tsx | 9828 | 4a37916a6ed9a0f48b2db98bd1047e17892f71b683af36f0d6cbfaccfbc64c5c |
| ?? | src/features/attendance/AttendancePage.tsx | 5991 | d021c2cca890907383e91af2fa95ef496d7aee0f05b34398a66a3c365e92aa49 |
| ?? | src/features/attendance/ServiceAttendance.test.tsx | 14413 | db947bd87eea90cf5592cc16e0fe4bffa18a38a4df68187645073070c619e0c8 |
| ?? | src/features/attendance/ServiceAttendancePage.tsx | 4051 | 929bc2a1e9ec44e088775e7535620622493467c25555d1ab64200251f57fa92a |
| ?? | src/features/attendance/attendanceWorkflow.test.ts | 3141 | 02cbed208995248e84ad36d6257d4282e6215ecf287aaa05419497c832dc57db |
| ?? | src/features/attendance/components/AttendanceCorrectionForm.tsx | 2847 | 3204e5b603c28621a6e81fee54d83132b144266f0d88552fc87fa5e4d35fd8a4 |
| ?? | src/features/attendance/components/AttendanceEntryForm.tsx | 4608 | 3e1c136fea70171b9103d07617e8951c75463819e5271d3ac1908e89c727f339 |
| ?? | src/features/attendance/components/MemberAttendanceItem.tsx | 1266 | 2164f4f3e371b92c39ea27f88d8ccc26208c8c4e494dd941292cd48eb1280ecd |
| ?? | src/features/attendance/components/ServiceAttendanceTable.tsx | 5680 | d2c0ad15df61f4fb4396f43700b2fbd449ad9bc0237df086642f108a9b86355e |
| ?? | src/features/attendance/components/ServiceForm.tsx | 3057 | db09b8cd73523adb03c79692972f127865e95d9c3e3016900437615669c931cb |
| ?? | src/features/attendance/components/SessionForm.tsx | 3420 | 99498b14537e26eaeeb9c98a917c2cd40b23ef16a0a81165124436a4d3adc5b7 |
| ?? | src/features/attendance/components/SubmissionReview.tsx | 2281 | c71ea32541c5738a7af075f9cb912a0fdb0502ddbba9c34dc7d3783697d704db |
| ?? | src/features/attendance/data/attendance.mock.ts | 386 | e32c14905cea08f459b7a258a2e0a2f7e050b45f6e8894d3ac4f204253468cba |
| ?? | src/features/attendance/data/attendance.repository.ts | 152 | 3be778572f0e287c979fe7b2dd7464060cb88eaa79a15fe87adfd2417fc7977d |
| ?? | src/features/attendance/data/attendance.store.ts | 8079 | c8f7cf03aab4cd3f4878a441a4d030be567d53c834611e86694a76f38a6144ca |
| ?? | src/features/attendance/servicePresentation.test.ts | 717 | c8636887a3887b89adc191faf1da11336501ee5f0189ef0c8d4ddc1eb0be73b7 |
| ?? | src/features/attendance/servicePresentation.ts | 660 | f117c0f0fee15baa76a6d32b8efb2a4517298ace18107124ae4dd2575649d055 |
| ?? | src/features/attendance/serviceTypes.ts | 1404 | 7178e910c6bd5ecf19669b68f9c41efc6b2ed0b49632a8bccbdf9a240854c986 |
| ?? | src/features/attendance/types.ts | 984 | ee157b6de0989da0a9b6177c1a80b5526cb2d5e45be2d8231023b1d7e4945adc |
| ?? | src/features/attendance/useServiceAttendance.ts | 3043 | 1bac0c2c006a12ffb645e6691bfcf3f71471d3009fb5c650acf6ea0e3f8bdca1 |
| ?? | src/features/attendance/useServices.ts | 2597 | 08e7f3d4c067e6876ef228906bbdecbb5305cf412fe2498fc30b49530dd3b3f0 |
| ?? | src/features/auth/AdminAccessContext.ts | 237 | be9a99c92da8962c01e820da97c4db412e5b6bf10f13283bafa834ce4f39e8b0 |
| ?? | src/features/auth/AdminGuard.test.tsx | 4926 | 90be1d72986e9c33f1fede9cbb26866834415b7bc9aa8715a4d1ece473c689a8 |
| ?? | src/features/auth/AdminGuard.tsx | 5567 | 00b76aa23efb2225c8b3336c919826fbbb8d725c18fe5ccb08669a10318e3835 |
| ?? | src/features/auth/AdminSetupPage.test.tsx | 1896 | 510e2df6a4f6fba1302ed92316cdec7db8196061c1b383c16192a4b9dd22a8a2 |
| ?? | src/features/auth/AdminSetupPage.tsx | 4188 | 62d37404ea907fab88f21a51791434075ce5fd9abca1235e942d4a1fd6155342 |
| ?? | src/features/auth/Login.test.tsx | 2208 | c1f2f994279bdf236e6b33dfe7aed9f188fbba29e62549d0ecbb86c6ec511c85 |
| ?? | src/features/auth/PasswordRecoveryPage.test.tsx | 7247 | a67b05696c603876a8325c12cce7a7c4b67f70d3618426f02b27d98b72e5c2b9 |
| ?? | src/features/auth/PasswordRecoveryPage.tsx | 8370 | 055071978f9e5753b096fd4c55b8715defeba809071d1d5d7bb6e0a7f0e9803c |
| ?? | src/features/auth/useLogin.ts | 381 | 9e7332896faef067f3a6a070fd8eb8aa14f9fd951ef9b837e64a5043eb0100e4 |
| ?? | src/features/auth/usePasswordRecovery.ts | 559 | 5c60bb19633063df44af37d31cf3c6b592c33e5e1d9309f4baed477cb5decde5 |
| ?? | src/features/dashboard/ChurchDashboard.tsx | 6790 | 41c5ee42d99e2f52f2fb3b87f013169b3c133029e2dc8e64e6e134b1e697e40b |
| ?? | src/features/dashboard/DashboardPage.test.tsx | 1518 | ab623dfb66ec98fac9d8ff54fec7dfd088f08f311a1ae1e79a2d792b2b62f848 |
| ?? | src/features/dashboard/DashboardPage.tsx | 4935 | 74b2518a179d38a986797df611d6b80e8f2375bb69ed4c0a069fa0c2e85091c7 |
| ?? | src/features/dashboard/MemberDashboard.test.tsx | 5274 | 567fec98568d42e4a1ed994813bd0fb87a3df816af8c1bdabb171b0493a6e8c4 |
| ?? | src/features/dashboard/MemberDashboard.tsx | 5021 | 5527ff1f5bfaca2ad1d9ee3869f0ceb693cc444c3e5c140082ef746fa2d95d56 |
| ?? | src/features/dashboard/data/dashboard.repository.ts | 604 | 0c636a9b3dbacb0c8dd8fe9b109c13581a0bbcd001cb66bb2fcefa038c9afca9 |
| ?? | src/features/dashboard/data/membershipOverview.test.ts | 1628 | d604d865e14158923603866585ec04e15355f6c4e54d58b617857e8f0a673991 |
| ?? | src/features/dashboard/data/membershipOverview.ts | 1352 | 027b77107bb6bf63c6c186da126566435f5ce769be63fd766b60a6b267995e62 |
| ?? | src/features/dashboard/data/monthlyVisitors.test.ts | 919 | 361505c97cf21e5f22720d694b6b0251b625de35b7367d546ba05bbdc76dcbc2 |
| ?? | src/features/dashboard/data/monthlyVisitors.ts | 910 | e84fa8dfcfaa4c206a18a52fcd77cbb08a4807d4ab9e23533bac16e2b7e8ce07 |
| ?? | src/features/giving/GivingDemoPage.test.tsx | 1036 | 141a70d96368d854bbf920f5c301754bc7f518163e217cccaf214510f3e72618 |
| ?? | src/features/giving/GivingDemoPage.tsx | 5798 | ad9438950a81fda16221bec7ff7fde89fa203ac4293cbd6cfc18a16c4faeaa6d |
| ?? | src/features/giving/GivingForm.tsx | 4550 | 7d7e435e429b9edcad0f8d7acfe5d2d4a392c8485a9a0c23a47d428d85d3f33b |
| ?? | src/features/giving/GivingPage.test.tsx | 9403 | 8db56b6d8386a496c513dfc7602c71e977861a72af5b896584ba4e069f17775b |
| ?? | src/features/giving/GivingPage.tsx | 11367 | 0056aa39ed303f7b4419a217f0a0bcbc108de558f3a34ee093a411255f672f8e |
| ?? | src/features/giving/GivingTypeTag.tsx | 346 | e050717fbe274cb7970fbe82df3842f0e068ed69c6774b835b190bd17aca2930 |
| ?? | src/features/giving/data/giving.repository.ts | 400 | 0aa7310d0cabd84962806d091a274a170a9ceab4295e9de40b8b1bb2d7788698 |
| ?? | src/features/giving/types.test.ts | 720 | 3505369baddc056643b77130a46e7ec8ee94aeb6fca89cc13cbb0b847e8634be |
| ?? | src/features/giving/types.ts | 2662 | 692a19e260bab48515a72f5166508f4ee7333cb2074cd9384274b089fb5d23a4 |
| ?? | src/features/giving/useGiving.ts | 1735 | 4bbcd3d88668fb2102b09532bfc7b202bc18465e8685204ba6b119193eb49558 |
| ?? | src/features/groups/GroupsPage.test.tsx | 2290 | 22ee016a07bba1269474ccc33a7319db61ce1c02343effdf991d52ce7696d7f0 |
| ?? | src/features/groups/GroupsPage.tsx | 2660 | 99d8b72bac61a6c18a584c0a386b5fd2c27b8e3c64b8089f16cae0c69a783024 |
| ?? | src/features/members/ConnectedMembers.test.tsx | 3852 | b3f1c4bd82f6371cc26e1dded4cfe0062b554b9d4ed784b5cdbe80e81a86159c |
| ?? | src/features/members/MemberDetailsModal.test.tsx | 3183 | a4f3822a8cc7dd18d1022a94c91358740391a8dc00389dd4232096c1db3d5c77 |
| ?? | src/features/members/MemberDetailsModal.tsx | 4139 | d15b4a94d38ddd6414cf338d6053e9fcb3e03d4b849e53e90335deb1e20a80cc |
| ?? | src/features/members/MemberProfileModal.test.tsx | 3781 | be2433d154dad0c7b357df0382a51d65e0d950ab13501069b8b4e5b73fe588e9 |
| ?? | src/features/members/MemberRefinement.test.tsx | 6061 | 4d5b2dee6a8348af2b03e6e5a94873b7df8c02cbd532aba33aca60d4631bb987 |
| ?? | src/features/members/MemberWorkflow.test.tsx | 4094 | cf82e7a80fcacedbb69901a7c6ff2fdbd8965f37d9383672f24b61d388b3eb98 |
| ?? | src/features/members/MembersPage.test.tsx | 1316 | 7630b707d3d1cd06446fd6a01ef651848c58e840cd79dbaa1a937fc0b53a2ec6 |
| ?? | src/features/members/MembersPage.tsx | 19479 | 00a2d269aeedf166f13f7e15d8f1211c4ff6628f989d27b5984c78fc63103d7a |
| ?? | src/features/members/MembersStates.test.tsx | 1189 | d4e532353a7ff5191ce044093fa74a58e54279b77077d279073ae3d39e2bef53 |
| ?? | src/features/members/components/MemberActions.tsx | 5502 | 8e297f349e65dce0c583fdeda5f4efcb647fbb921557faf68078fcc5ce2b6b21 |
| ?? | src/features/members/components/MemberAvatar.tsx | 386 | 6deeafae7a557b8342fd11473b2dd1d5854646ae12f04bcead7d5df4c0959ec2 |
| ?? | src/features/members/components/MemberForm.tsx | 5417 | 0f7ff0067098af4dcebbc40bb8e486e8c2813c94b9566ff95373e81997781ca0 |
| ?? | src/features/members/components/MemberProfileLink.tsx | 1036 | 3dd65bf976d26f1b614da0c6762a67068ccca9b869e84b589aece45192e35359 |
| ?? | src/features/members/data/members.repository.ts | 284 | acd65c634fd995e24090ce5cd6ff9961d2bb51c03a3fc42dd4f7006846763169 |
| ?? | src/features/members/data/members.store.ts | 1812 | 3745d2039f07401e974bc30bd8ca104f1ddb46215b2340d9919d80346777d8e8 |
| ?? | src/features/members/data/repository.types.ts | 692 | 35a83d21578c05b5f011068575dc7e7eb1d3d76bf341e5f30857c792615299d0 |
| ?? | src/features/members/memberPresentation.test.ts | 938 | d357d5b33bb274c1132ff4c4d260cbe5ee1fe7d6f1b09457fba936a7c4d8af50 |
| ?? | src/features/members/memberPresentation.ts | 1317 | 403fc21aa9b57f83ddfdc17ea806086d1f2526c6be052e1af0cdd8f18da30054 |
| ?? | src/features/members/memberValidation.test.ts | 1553 | 4999a7d9a8652d25045a440dbdb067a3e68b6c791df9cf2354a2ce105f645d26 |
| ?? | src/features/members/memberValidation.ts | 2131 | 06cb87daa3f3ca3fb758213b9b1ff0462d1e6592ecde3cfe96a4ab3327e24454 |
| ?? | src/features/members/queryWorkflow.test.tsx | 3064 | d328e4463863b22cad702249ab8b0db924391f9b00dc949dc84ef4411b745826 |
| ?? | src/features/members/types.ts | 461 | b190002f87c31a7f13eb7c7534356ce5e4a05a524255dafbefd49b150f2e7cd3 |
| ?? | src/features/members/useMemberMutations.ts | 4225 | 23cc5efbf35974ae70e4c27424ae4ca28a2bc620bf0033d9a0d7547bc3af8824 |
| ?? | src/features/members/useMembers.ts | 1692 | ed4243489f715f9a21eff67a4cc6339f98ba02128e9655141b74736dcaa99ad6 |
| ?? | src/features/reports/ChurchReportsPage.tsx | 8391 | 7b9afcdb2962ae614ecb9323949eb25067d6510ebe02fae1e55dc67f9e38dcf4 |
| ?? | src/features/reports/MembershipReportsPage.test.tsx | 3861 | 69076e8124414e0c1b659f4999d15d7189886a25133de8e47f96166f40309c4e |
| ?? | src/features/reports/MembershipReportsPage.tsx | 7198 | d59cae41536302b72d15cffe5920e9316d4faf896eeb9be43a32bb54283c1d53 |
| ?? | src/features/reports/ReportsPage.test.tsx | 743 | ec2b2bb77f2eaf59aca9df4185b937f86dca77202d0d272367288230d0eb7b4f |
| ?? | src/features/reports/ReportsPage.tsx | 4379 | 1ec8d409096917eb58e169dacdeb9261c6f12f52f0f8348c03d7647ed2d32f29 |
| ?? | src/features/reports/RevisionII.test.tsx | 4998 | f018ce183f1ea785ebfe77849a622300e7ba71530540f93f7d9e0863a8756913 |
| ?? | src/features/reports/analyticsTypes.ts | 1420 | b7fcc0f328c2ba82467a2a80a05e823cd1bfb31043eeca6445fc5dc7f9c31239 |
| ?? | src/features/reports/data/membershipReport.ts | 1607 | 320dda94d275abffb8531793fa7a2e4d5e2fb64d783cadf3bf112b7cc85acd45 |
| ?? | src/features/reports/data/reports.repository.ts | 602 | f00f169179a62948515e8952dcd9647d5fed8d6a9c287bfc9f89e53b2ddb9379 |
| ?? | src/features/reports/reportSeries.test.ts | 989 | 974f662e9b4a3a0466addfa00f12c7706156b1de58d0c58833b6175f0d7676ae |
| ?? | src/features/reports/reportSeries.ts | 1738 | 2702ffb46300659a8e878e3adb6d3e61f0746c91091e8181a47ccd7ef2ee393c |
| ?? | src/features/settings/SettingsPage.test.tsx | 4729 | 15dc4c7e2ee3617b715df8511a6f5574d14690489cb4c09276e102d545a83407 |
| ?? | src/features/settings/SettingsPage.tsx | 12762 | ccf33c3b3ffd6ce280ea1cec6bd0fba2c7224b5bf281296f7fe57f73a4052119 |
| ?? | src/features/settings/backup.ts | 694 | 319fe5bb19e4cba99e723795fddebd950d5b7438c4c44284f56fa740fd4515c7 |
| ?? | src/features/settings/backupValidation.test.ts | 2702 | 36562e04dea416c522d24cebecdaae69271ca6d67c1b735f3de9103df41701f5 |
| ?? | src/features/settings/backupValidation.ts | 8029 | bf48b91c59009695b5790f4fa5c4abc4921617a97caae51f877b2ffb67e3c978 |
| ?? | src/features/settings/data/settings.repository.ts | 335 | d6d4657bbad6fde4f4539c78d9ba3df091ae5ea28d9b79e049578cfac6a6f78b |
| ?? | src/hooks/useDemoQuery.ts | 738 | 624604dfbc04315ef9b00779bb869e99f19a0ddf1e90205d8696e47d050b6c81 |
| ?? | src/hooks/useSectionReveal.ts | 797 | e9bde2a52e465200ed20b6de7b02d57bd43e961311d5990f1c5cbc4a76c54b22 |
| ?? | src/layouts/AdminLayout.test.tsx | 5248 | b40efe252c0dc437483b7c0e9b5a4d5d8a7f5237749d5e9ca507b23b77908712 |
| M | src/layouts/AdminLayout.tsx | 4976 | 027ea8c9278476bbb6b473e7d8ec03ac95c04314b7771b3a5902c5ea213e2ea0 |
| ?? | src/layouts/admin/AdminDrawer.tsx | 1730 | c87842d7790ca241d1a32aa3b7c6fa42f187546c2e1e7fcb4af96a48fe6ef693 |
| ?? | src/layouts/admin/AdminSidebar.tsx | 2591 | fa17cb36479e84eac54a7c784f6ed38cf52490ae0c965800b17395650acd3b5a |
| ?? | src/layouts/admin/SidebarAccount.test.tsx | 1573 | c410107058f02cedbdb6be2cfed053df6d20446316c19bc43dcec70f4b3f1839 |
| ?? | src/layouts/admin/SidebarAccount.tsx | 2281 | 9ff101317d9f845d84b8a607520020b962a8886bc36f2095c41a2976e5132de5 |
| ?? | src/layouts/admin/WorkspaceContext.ts | 93 | 569b1bd4b27fd381bb58c43551147bcf1aebdc4a9967e1cdfd0ef323cc1768bf |
| ?? | src/layouts/admin/navigation.ts | 945 | 78c27e5b4f5db2344e21c2feadf3655b631d48cd39842bbcb163da587183cc0a |
| D | src/lib/supabase.ts | — | DELETED (pre-existing) |
| M | src/main.tsx | 456 | ce4bb366707d666cd9c652c3410aa29cbb78d4687b1ab84c6210e97ec4c10e51 |
| ?? | src/mocks/fixtures/churchDemo.test.ts | 1737 | 0c9e25fcf3d0b619c8cc228560bce1821f0fe32f47770ce17dd7538590b82c72 |
| ?? | src/mocks/fixtures/churchDemo.ts | 3860 | 0bf1a6c27cb3dbbb16e444914052badf2111ebbbb7d20478a870aff01ce71e50 |
| ?? | src/pages/AdminAttendance.tsx | 156 | 6cbb68c2fe0c5c1e952b9896f30fec41e012676a21bb1882fd6cc3bf54c3a6ae |
| ?? | src/pages/AdminServiceAttendance.tsx | 112 | a78392a88509e009632ecc5e3214cbc3866e43b858dab223a496919ea499342c |
| ?? | src/pages/AdminSetup.tsx | 145 | ad862b35c90bf295c722f64e1fc7329e25230b9f6ebbe896b9c693552c22d2e6 |
| M | src/pages/Attendance.tsx | 5525 | 6784698478e63ca0c80a6d6769cb9a98bc64d5cb5f1d8d85a7ffa25194c90a49 |
| ?? | src/pages/Dashboard.tsx | 151 | 6b190182c35ae7af12b02cf4660930a253c92ea2bdaa3d63c0639c5a21cbef32 |
| ?? | src/pages/Giving.tsx | 135 | ccbced3c09a4de815dbf2e70d6df11af789c97d2aa8fea1638d2e1bea157c02f |
| ?? | src/pages/Groups.tsx | 70 | 8d88d3da9f64a9cb3f3a0d79c372b343be27b79acd293528c024c583e5b16fc5 |
| M | src/pages/Home.tsx | 987 | c887e87ce900b44adb01c73b52d167556357f6442431a8b6b249bd3fa8bb742d |
| M | src/pages/Login.tsx | 2815 | a8c25492143250a569c419302dbc07096c4331a6eb9623476b6de097c4216759 |
| ?? | src/pages/Members.tsx | 335 | 7bad14b86ac7bccc94119d09e5543de72b54cff806e6a0c3b02445fe204c7d3a |
| ?? | src/pages/PasswordRecovery.tsx | 249 | 8d3007514f8aaee92c7c1fa82aa8e7f847e6d2caf529ad2ad3991c2538c02ec4 |
| ?? | src/pages/Reports.tsx | 151 | d9f5016ba1fddc5774f76426af5323ab31e69033ae6b113117d620710d574e5c |
| ?? | src/pages/Settings.tsx | 143 | 217efbb50387fd7e7a43b1488aa1c9da9bb3cd245c75f12be9a37f2390a4c762 |
| D | src/pages/admin/AttendanceManagement.tsx | — | DELETED (pre-existing) |
| D | src/pages/admin/Dashboard.tsx | — | DELETED (pre-existing) |
| D | src/pages/admin/Giving.tsx | — | DELETED (pre-existing) |
| D | src/pages/admin/Members.tsx | — | DELETED (pre-existing) |
| D | src/pages/admin/Reports.tsx | — | DELETED (pre-existing) |
| D | src/pages/admin/Settings.tsx | — | DELETED (pre-existing) |
| ?? | src/services/adminAccess.test.ts | 750 | 6f97238359a5d2fcacba99e024acacce9cfeb304511541a813a1541158aca193 |
| ?? | src/services/adminAccess.ts | 812 | d4072c2631fe1756828400c103c664a5b0a8eb0b400430de83834cc2eae27d81 |
| ?? | src/services/apiAnalytics.test.ts | 1243 | 5fc177e91c85cf129ad6d02babc9f2fb4625cb3e06b6594c4a08d54f740a1490 |
| ?? | src/services/apiAnalytics.ts | 1283 | 0295f63210d0e27aec3482eebf17f4b0769b22e20462255acfc6f54fcbfed87d |
| ?? | src/services/apiAttendance.test.ts | 5878 | fa40305ab06a00fa8b9f38525e2bc42eb77cb5f435c8e0e4955de63653dcd50e |
| ?? | src/services/apiAttendance.ts | 6680 | 8134b5cc0fd83c808cc000461ce813124336e6abbd4e1d56eacf09e93982b3a8 |
| ?? | src/services/apiAuth.ts | 3655 | 927f1755991dce604c389faffd572a50bf925b77d57d0865518225f149875929 |
| ?? | src/services/apiExports.ts | 2022 | da6b2634f6518ebf76ae7eefe4436bd5c8337eac9ad186494acd7c34e552c1f4 |
| ?? | src/services/apiGiving.test.ts | 2531 | 581f636f8920a9360b15f45bf7290cc1228575e8db513db51d42da5420a60bdc |
| ?? | src/services/apiGiving.ts | 3039 | d0c656502cafd304a3157646a03457bc53f2f3d190add69a39f34ffd0f0f08ea |
| ?? | src/services/apiMembers.test.ts | 4496 | 1ae4c90bcd25359957d3575711ac1819dce07ad682e216c8175f6d5b171108a5 |
| ?? | src/services/apiMembers.ts | 4912 | 58b81f7b7a261c29e791faba82d06a781d7c12800978619a28f8bb43658b719f |
| ?? | src/services/apiReportSeries.test.ts | 2080 | 74ea118559cfc0c38831addcdf64105617c78a9e0031f099889d2e432b3afe92 |
| ?? | src/services/apiReportSeries.ts | 1484 | b653570a7df24ef0c9a94e7e6fdd429351256b3e0f5654a76b4265b36382df5e |
| ?? | src/services/apiSettings.test.ts | 1106 | 05f57352e5802acf60979f48ba78e4e421ac91eeb36861d72e8bfae239067982 |
| ?? | src/services/apiSettings.ts | 2541 | fe6343bdb412f60cd1a7f8720e5ca9bd407362e00a3f4603619d1c20083e4d73 |
| ?? | src/services/apiVisitorAnalytics.test.ts | 2235 | 859a367ef816f8db33f9f7633230994f34e92958e45123b75bf18aa7330b28e2 |
| ?? | src/services/apiVisitorAnalytics.ts | 956 | 6e95d813fb0a3a9e660bd8125f09d71f983544e95783b81652582557cdbfc747 |
| ?? | src/services/queryClient.test.ts | 658 | fe5a7fd0c59c1e068d40e6898334d9f22c34e0516df2f351bce79faa421f3ef3 |
| ?? | src/services/queryClient.ts | 715 | b994aad6ebfec3f5787d9e64881e85d752e3749704013ebf667d14e077298bcb |
| ?? | src/services/supabase.ts | 813 | 6ac710e1b259a0c8780fca042cbbd93d25b6d9f811d5478d6977952a48e4a16f |
| M | src/styles.css | 40583 | 1028c367e7185412bdbdcab9ecb399208a17562613d038b08ba33b3f873056dc |
| ?? | src/styles/admin.css | 38675 | cf997c152f77c0b6365d230df5cd09b38a85c96e76a6f34eff83388f47426eeb |
| ?? | src/test/database/auditPreflight.test.ts | 3951 | 71cbe92277e078749b9fa4a2e139b37a3b07add651a3f6b771e2204573fc3ef9 |
| ?? | src/test/database/foundation.test.ts | 5876 | 8535ddc92c30e91c9a4891fbf2322574d33d5a967c6f9cd73af225f890f20f35 |
| ?? | src/test/database/givingRecords.test.ts | 5416 | 8536e23ebe1e85ea95415a7cfd95038580110822be31dbc351b65cabd511e8d9 |
| ?? | src/test/database/memberManagement.test.ts | 4373 | 541d4ac0356de0974a67940d51b1d68378dbba6633c581d210f8bc9c9f94307a |
| ?? | src/test/database/passwordPolicy.test.ts | 2109 | 7cea305701d7d3d19788d66a35fe3b782e835b7fdf2b6d37f2d03a2bcbdb7d29 |
| ?? | src/test/database/revisionII.test.ts | 5671 | 09cb1769235b5ca746ba87032546ab164b888ccb8437bcfae2287fb76f8a647b |
| ?? | src/test/database/revisionIII.test.ts | 3844 | b7f90fe3bbcb0841f553a946289f5d2ab1d36c15df5ec19e4a462f9275007741 |
| ?? | src/test/database/revisionIIRelease.test.ts | 13853 | 5a8180e72fa6ce2d968c30154cbaf8b2d41f17ff16aac10ae76c900b54720e61 |
| ?? | src/test/database/serviceAttendance.test.ts | 5042 | 5703040485b02fa4f70001a7fb84bbc030cf7a550d6e7bb5154cbbdcabbaf074 |
| ?? | src/test/render.tsx | 873 | a78ce35fc2cbbf23df94dcb9380f484e01cd75a1ddca8dc427d3354d0cfff2e9 |
| ?? | src/test/setup.ts | 1096 | 9d4238bc265efbe3f15765ad50c53e228716a99f415da1a411d488d5c29445e1 |
| ?? | src/test/visual/RevisionIVFixture.tsx | 1952 | c0488f3820a88ace0f29457a13fc32a49669406c6cd12f6b245cca1050790104 |
| ?? | src/types/database.generated.ts | 16133 | dd5a621a51dde5c7a60eb87f81d561d6fab26bc69f56113e4eaa823f02d79255 |
| ?? | src/ui/Button.tsx | 1100 | 0c66ccef54dc1fd28f1102a9c65de343dbadcb0169e6cf0e4c9b1dd434ea814f |
| ?? | src/ui/ButtonLink.tsx | 686 | 833caa130af4913e0d128a7e845f329d01d0723a677a3a4edeae4d509f786aec |
| ?? | src/ui/Charts.test.tsx | 3599 | 95abf6aca8726b47f3f6e9d592659ad0aa3552ee0cf13d782194bb9be77e2a90 |
| ?? | src/ui/Charts.tsx | 8480 | c6204ea8a5590131ae68f90dd037cef5a9c235ba6276da01d53924db2c14fa6b |
| ?? | src/ui/Checkbox.tsx | 491 | d55c3a3efcb675f33de0602ea1a4324e2a3ab6a3154da95c878bd5295d6d562f |
| ?? | src/ui/ConfirmationModal.tsx | 983 | cea63261177d068921281d63c451552e0ddd890682c45fb92cf42cfff2d4210e |
| ?? | src/ui/DataTable.test.tsx | 1411 | 0e8ac9c1fc43b5689f043fb2e5fb4e70c84b136af7ae209b18ebc896160a82c1 |
| ?? | src/ui/DataTable.tsx | 1616 | 9745a23f39f59f957f6effe051207105efd8e85ee6d214f9e881b7082a189969 |
| ?? | src/ui/EmptyState.tsx | 395 | 1db42eff1f4b4a04626024d9b85f31eebe00ec1997dca36732efae109a16abd5 |
| ?? | src/ui/ExportDropdown.test.tsx | 1129 | 185ae6c36942cbe78fc4cb570f247ffbfd166fff6cd7529ea766aa8b96f84c70 |
| ?? | src/ui/ExportDropdown.tsx | 3906 | baab78b4e8b1b5e23c92605ad5b04d2f9fb8453c0e08224f8a9fa4dba47125e0 |
| ?? | src/ui/GroupTag.tsx | 391 | 1be3a7f12f337136b748458b74a1415ca91d9f27196ec1ceb3b75966c9a6aedb |
| ?? | src/ui/MobileExportAction.tsx | 356 | 7a3063ccefa2fff7b0448237e706c485593ac6746f43cf64739a59e59cdabd89 |
| ?? | src/ui/Modal.test.tsx | 2985 | 79afac950239bd94d139a8ab36bce6341f27a32fb9e34a933404aae3b0a19407 |
| ?? | src/ui/Modal.tsx | 5178 | b5a9626f1adda689f00fda995b34220f74c29b7712d4b243f675eea3701f1454 |
| ?? | src/ui/Notice.tsx | 495 | d69d23104d3b1da2b142bff4fe250f88432c7899ee72d8f29e161876a61ef005 |
| ?? | src/ui/PageHeader.tsx | 348 | e91f2229eee0244df989a5063c102896709314dbb16719ca56b980e2d4ae83a2 |
| ?? | src/ui/Pagination.tsx | 1208 | ed9524e8d8039318e47ca476db132860eec0cce5dcebe9f5b952ca88e0e41aa5 |
| ?? | src/ui/Panel.tsx | 573 | 3066a7938ae0d9d64119d979bd7c8ae3b09a20b7ffc3b70a73bd295cb9f9dbdd |
| ?? | src/ui/Primitives.test.tsx | 1486 | 0e6744154eee9f61bc666d0dafd57944d63ae4c081b1ae37289c95673d1c161a |
| ?? | src/ui/QueryState.tsx | 657 | d77d301224a8bd3e393762d337edbf2de627d2e68fc27e972cc31a32c2959ce7 |
| ?? | src/ui/SectionHeading.tsx | 610 | 3b5c14d774225604fabbc16262634939be7fdbdf836afee0f3bd4a2eef9309b5 |
| ?? | src/ui/SelectField.tsx | 882 | d13c6a2d5f260eab3952e85b081acda21e738cc06d9b5a8a003c5e6f72dcd444 |
| ?? | src/ui/StatCard.tsx | 399 | 8c114ad9572019481925e0b27e29a3d6d9ab5a9628d55bfc6cb365759aa85721 |
| ?? | src/ui/StatusBadge.tsx | 323 | f03cb92dcb9cd29234812c56248d2f592545a42587f298e7e4c949fa7ccd94b6 |
| ?? | src/ui/TableToolbar.tsx | 343 | 2ef7c2f16e4515021bd3ecb56f18b82a747d446d74a25432115142ebb4b47a7d |
| ?? | src/ui/TextField.tsx | 1213 | f144654fd1b2050cbd95e570d05aa5727d8e6da3c79364ed0ca5342d4ec6ea76 |
| ?? | src/utils/exports.test.ts | 1433 | e1a08b6eef02a6f59fbf7626c0eed3f2018bfdb1e20da64d57c706424e422992 |
| ?? | src/utils/exports.ts | 4902 | 3a65cbc8c5d5d3b30da3da47c9f04eda7bbf981d04b4a609fc5710a7266a4a5a |
| ?? | src/utils/formatters.test.ts | 347 | f4600197786ddf921040e5454e3dc87674eb759af856e461f02e1173d4912b3e |
| ?? | src/utils/formatters.ts | 703 | a53c0b74739ae1545e610cbd9f2e6f6abe7a45827c97a7ce2d1f62141c0549c0 |
| ?? | src/utils/mobileNumber.test.ts | 585 | 208d69fa0f7a4aa6ccecdb825476632ebb0cdad21e47654ab9ddd5bbbcb88fea |
| ?? | src/utils/mobileNumber.ts | 425 | 1bac61c7d0a7cb303127a1deb887ad4482f1a54c5aaf7925f6845c8acd66e21a |
| T | src/vite-env.d.ts | 214 | 8098a28c0fe963a0e52387ca5c195aaaa53eef5ed3b255fd3daa6c41ae79603c |
| M | supabase/config.toml | 16430 | 478f3f145db398d7f7c043cc75ce78e012fbcadc4606fc3be3d2b40517b28790 |
| ?? | supabase/migrations/20261110000100_member_foundation.sql | 7417 | 1a137159649df0cab63d3c9f03d7cad9164e1548a543cfd71a6b612c0e9b9b95 |
| ?? | supabase/migrations/20261110000200_password_only_admin.sql | 548 | ba18f8378914e5e1a04f8b151551c490a0256880c369175080e26628ebedfb0c |
| ?? | supabase/migrations/20261111000100_member_management.sql | 2211 | 3d04e035a429cc52ca06eefedba3106f93d7fa4334fa355f73fb62a34bc2e5c6 |
| ?? | supabase/migrations/20261111000200_service_attendance.sql | 3041 | 1c64991191f0c57ae4c8559131e0820465a1479a062d7e6dd2b4092d39833514 |
| ?? | supabase/migrations/20261111000300_giving_records.sql | 10739 | 9521cfbdc0a4083823410fafafe2294c6fb5613373f3859e7fecc7ed6273bd3b |
| ?? | supabase/migrations/20261111000400_admin_listing_pages.sql | 3067 | fc5d740a5192a695a1ab69b2bc841f1ff0a88196da0bc64a331a92b1da20e19d |
| ?? | supabase/migrations/20261111000500_reporting_settings.sql | 11634 | 00d3bc03b18c1865f836d41b7be1acc14ce734fb578e611c8589d7363afcdfd6 |
| ?? | supabase/migrations/20261111000600_backup_restore.sql | 17743 | 94d153608cd0197c816a0fc85acf5ff0e6d10cb1ac6f8d67e55e31ee9412230a |
| ?? | supabase/migrations/20261111000700_filtered_exports.sql | 3113 | b46fc4e4296180c6c0c8cd33e56cd907995981ba25a2675b820d5d98c901158d |
| ?? | supabase/migrations/20261112000800_dashboard_refinements.sql | 3165 | 4313bbb2e42ef85084afa427eedaa0117b2a89b8b2c19f05db52ab7eaeda9700 |
| ?? | supabase/operations/provision_first_admin.sql | 1057 | 9b6a1296136b2a9b83e40f34e9d9f2f153ef2da9d05375d5545f46448c738b3c |
| ?? | supabase/operations/revision_ii_audit_preflight.sql | 1215 | 07424586bd98e55ea5c54aba9398e265dabf9a8f7547ded0fe05211314bc4029 |
| ?? | supabase/operations/revision_iii_dashboard_verify.sql | 614 | 290c66838aa19e5daf96c60ca3c299caeab79d683160ac10cabbe4c56b131f15 |
| M | tailwind.config.js | 2231 | 57f8b77d6cf0987482e0b88f44d74798f81775a1bdefc8d5186d9730aee5c017 |
| M | tsconfig.json | 425 | 1f8dae17cb4d359909ec3c15e0c5a382e78413c4a66978b5f322c7c1086d85b1 |
| M | vite.config.ts | 135 | c28ed176f4fb879e3475bd537a23b8dc0cf0f66ef3708355e7e892a18ef46876 |
| ?? | vitest.config.ts | 289 | a95ed21fe661c6e018dd181d214774d9b2a946c3f03d02b3057dec316deff34d |

