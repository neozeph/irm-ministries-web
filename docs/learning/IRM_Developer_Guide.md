# IRM Ministries Cupang: Developer Learning Guide

Understanding the Codebase, Building Features, Debugging, Testing, and Deployment.

**A practical handbook for the maintainer**

Source snapshot: November 23, 2026 (Asia/Manila). Based on the current working tree, including uncommitted improvement specs. This is a source-code guide, not a certificate of production readiness.

Read with the repository open. Paths are relative to its root. Code marked **excerpt** comes from the implementation. **Practice** examples are learning tasks, not new project features. Use fictional records in local tests or explicitly approved staging.

**The learning habit:** find the page, follow the hook, inspect the service, read the database rule, then prove the result with a test.

<!-- pagebreak -->

## Contents and how to study

[[TOC]]

### Your first reading session

1. Read Chapters 1-3 to build a map of the application.
2. Open the referenced files and explain each responsibility in one sentence.
3. Keep Chapters 4-7 beside your editor rather than memorizing every term.
4. Complete the exercises in order. Use Chapter 10 as your desk reference.

### Reading key

**What** defines a concept. **Why** explains its purpose. **IRM** points to its actual implementation. **Try** gives you a small way to check understanding.

A browser page is not a database table. A passing local test is not a successful hosted deployment. Keep both distinctions in mind.

The companion `IRM_File_Inventory.md` expands the file map. Numbered improvement history lives in `docs/specifications/improvements/README.md`.

<!-- pagebreak -->

## Chapter 1: Project overview

IRM Ministries Cupang combines a public church website with a protected administrator workspace for church records. The inspected source does not establish an expanded meaning for IRM; this guide uses the project's name as written.

| Feature | Actual implementation | Main source |
| --- | --- | --- |
| Public website | Church content and navigation | `src/pages/Home.tsx` |
| Members/groups | Directory, filters, edits, archive/restore, restricted deletion and group summaries | `src/features/members/MembersPage.tsx` |
| Attendance | Services, paged rosters and present/absent records | `src/features/attendance/AttendancePage.tsx` |
| Giving | Revision-aware receipt records and payment-method labels | `src/features/giving/GivingPage.tsx` |
| Reports/dashboard | Database summaries, trends and ranked attendance | `src/features/reports/ChurchReportsPage.tsx` |
| Settings | Church profile and guarded backup/restore/erase | `src/features/settings/SettingsPage.tsx` |
| Accounts | Invitations, acceptance and separate approval; operator-only management | `src/features/users/UsersPage.tsx` |

**Stack. What:** tools that work together. **Why:** each solves a different problem. **IRM:** the tools below separate interface, data and verification. **Try:** identify which handles a click and which permanently stores a member.

| Technology | Purpose in IRM |
| --- | --- |
| React 18 + TypeScript | Components and compile-time data contracts |
| Vite + npm | Local development, dependencies and browser builds |
| React Router | URL matching and nested layouts |
| TanStack Query | Server-data loading, caching and refresh |
| React Hook Form | Field collection, validation and submission |
| Tailwind + custom CSS | Theme tokens, utilities and shared classes |
| Supabase + PostgreSQL | Identity, protected APIs and persistent records |
| Vitest / Playwright / PGlite | Functions, components, browsers and real local SQL tests |

### Implemented versus released

**Implemented:** the features above and local deliverables for specs 001-015. Giving methods are labels, not online payment processing. **Partially accepted:** staging migrations 014-018 and 41 hosted read/API assertions passed; a staging administrator was activated. Full authenticated browser, larger-data and recovery acceptance are not all closed. **Planned/pending:** Vercel frontend release, production migration verification and hosted CI evidence. Do not label those as completed deployments.

<!-- pagebreak -->

## Chapter 2: Project structure and file guide

### Selected actual folders

```text
irm-ministries-web/
  src/
    main.tsx                  # browser entry
    App.tsx                   # route tree
    app/AppProviders.tsx      # query cache and notifications
    pages/                    # route wrappers and public Home
    layouts/                  # administrator shell/navigation
    features/                 # auth, members, groups, attendance,
                              # giving, dashboard, reports, settings, users
    services/                 # Supabase adapters and session helpers
    ui/                       # reusable controls
    utils/                    # formatting, export and identity helpers
    types/database.generated.ts
    test/                     # setup, SQL/server tests and fixtures
  supabase/
    migrations/               # ordered SQL changes
    functions/user-management/
    operations/               # reviewed database operations
  e2e/                        # isolated local browser tests
  staging-e2e/                # real staging anonymous checks
  scripts/                    # test servers and guarded staging tools
  docs/                       # instructions, specs and evidence
  public/                     # static assets
```

### Learn these files first

| Priority / file | Responsibility and why it exists | Communicates with |
| --- | --- | --- |
| 1. `src/main.tsx` | Mounts React and installs providers/router | AppProviders, App |
| 2. `src/App.tsx` | Public/protected route tree and lazy imports | pages, guard, layout |
| 3. `src/pages/Members.tsx` | Turns the group URL parameter into props | Router, MembersPage |
| 4. `src/features/members/MembersPage.tsx` | Coordinates filters, page state, forms and writes | hooks, repository, UI |
| 5. `src/services/apiMembers.ts` | Maps rows to Member objects and sends requests | Supabase, validators, types |
| 6. `src/features/members/types.ts` | Defines Member, categories and status values | form, hooks, adapters |

Start with one screen, not generated types or a large SQL function. The companion inventory lists additional files, their reasons for existing and their dependencies.

<!-- pagebreak -->

### Chapter 2 continued: responsibilities and dependencies

**Separation of concerns. What:** each layer has a focused job. **Why:** validation can change without redesigning navigation. **IRM:** pages compose features; hooks coordinate server state; adapters translate data; SQL enforces durable rules. **Try:** explain why a React button should not contain a migration or privileged credential.

| File | Important symbol / reason | Depends on or serves |
| --- | --- | --- |
| `src/layouts/AdminLayout.tsx` | AdminLayout: shared shell and nested content | Router, sidebar/drawer |
| `src/features/members/components/MemberForm.tsx` | MemberForm: collect/validate a MemberDraft | validateMember, UI controls |
| `src/features/members/memberValidation.ts` | validateMember, normalizeName, manilaToday | form and apiMembers |
| `src/features/members/useMemberMutations.ts` | useMemberMutations: writes and cache refresh | repository, query client |
| `src/features/members/useMembers.ts` | memberKeys, useMembers, useMember | directory/detail queries |
| `src/features/members/data/repository.types.ts` | MemberRepository: data-operation contract | real adapter, test fixtures |
| `src/services/apiAttendance.ts` | supabaseAttendanceRepository: map/service/roster operations | hooks and SQL RPCs |
| `src/services/apiAnalytics.ts` | analyticsRepository: dashboard/report reads | dashboard, Reports |
| `src/services/queryClient.ts` | createQueryClient, clearPrivateCache, privateCacheEpoch | providers, auth, mutations |
| `src/features/auth/AdminGuard.tsx` | AdminGuard: identity and active-approval check | Supabase, cache, Router |
| `src/services/apiExports.ts` | Complete authorized export paging/cancellation | feature export handlers |
| `src/utils/exports.ts` | CSV/PDF construction/download helpers | export callers |

### Maintenance files

`package.json` defines commands and Node 24; `package-lock.json` fixes dependency resolution. `tailwind.config.js` defines theme tokens. `vitest.config.ts`, `playwright.config.ts` and `.github/workflows/test.yml` govern verification. `vercel.json` configures Vite output, admin deep links and noindex/private headers.

Read `docs/AGENTS.md`, `docs/feature-workflow.md` and `docs/testing/e2e.md` before changes. Migrations change the database; `src/types/database.generated.ts` describes a schema for TypeScript. One does not execute the other.

<!-- pagebreak -->

## Chapter 3: How the application works

### Startup and composition

```mermaid
flowchart LR
  A[main.tsx] --> B[Providers + Router]
  B --> C[App routes]
  C --> D[AdminGuard]
  D --> E[AdminLayout + Outlet]
  E --> F[Members wrapper]
  F --> G[MembersPage]
```

**Composition. What:** build a screen from smaller components. **Why:** pages share a shell without duplicating it. **IRM:** App nests admin routes under AdminGuard and AdminLayout; Outlet displays the chosen child. **Try:** follow /admin/members, then /admin/reports, and identify what stays shared.

### A real write: save a member

```mermaid
flowchart LR
  A[MemberForm] --> B[validate + onSave]
  B --> C[Mutation hook]
  C --> D[apiMembers]
  D --> E[Supabase + SQL rules]
  E --> F[Confirmed result + cache refresh]
```

1. MemberForm registers fields. handleSubmit and its resolver show errors for invalid values.
2. MembersPage supplies onSave. useMemberMutations calls the repository's save method.
3. apiMembers validates again, normalizes values and maps name to full_name.
4. A create inserts a member. An edit matches both ID and expected updated_at. PostgreSQL enforces constraints, access policies and audit triggers.
5. A confirmed result updates detail cache and invalidates affected lists, groups, reports, selectors and attendance queries.

**Queries, mutations and caches. What:** a query reads, a mutation changes, a cache reuses responses. **Why:** efficient pages should not download the whole directory. **IRM:** connected Members uses list_member_page; Attendance uses bounded roster/period RPCs; Reports uses church_report_page. **Try:** inspect p_page and p_size in a local fictional browser request.

**Epoch guard. What:** a generation number for private cached work. **Why:** late replies must not restore data after logout. **IRM:** clearPrivateCache advances the epoch; mutation callbacks compare it before updating state. **Try:** trace one such comparison. Invalidating a cached response marks it outdated; it does not delete a database row.

<!-- pagebreak -->

## Chapter 4: React, TypeScript and frontend fundamentals

**Components and props. What:** reusable UI functions and their inputs. **Why:** reuse markup while callers choose behavior. **IRM:** Button accepts loading/disabled/variant; MemberForm accepts member/onSave/onCancel. **Try:** find where its parent supplies onSave. The form does not choose the database adapter.

**JSX/TSX and conditional rendering. What:** UI syntax inside code; .tsx combines it with TypeScript. **Why:** display changes with values. **IRM excerpt**, src/ui/Button.tsx:

```tsx
{loading ? "Please wait..." : children}
```

**Try:** explain both outcomes. This is one button whose content changes.

**State. What:** component memory across renders. **Why:** a search box must remember text. **IRM excerpt**, MembersPage:

```tsx
const [search, setSearch] = useState("");
```

**Try:** find the setter used by the input. State updates request a render; changing a plain local variable does not have the same effect.

**Hooks and effects. What:** hooks connect to React behavior; effects synchronize outside work. **Why:** timers/subscriptions need cleanup. **IRM excerpt**, inside MembersPage's useEffect:

```tsx
const timer = setTimeout(() => setDebouncedSearch(search), 250);
return () => clearTimeout(timer);
```

**Try:** inspect the dependency list. Debouncing waits for typing to settle before committing a request.

**Functions and event handlers. What:** named behavior run in response to an action. **Why:** submitting a form needs an explicit path. **IRM:** MemberForm uses handleSubmit with an async callback, then awaits onSave when not busy. **Try:** follow pending state into disabled fields. UI prevention helps, but server rules still enforce validity.

**Routing. What:** map URLs to screens. **Why:** bookmarks and Back should work. **IRM:** /admin/attendance/:serviceId selects a service; /admin/members/:memberId opens member detail. **Try:** distinguish these path parameters from the ?group= search parameter in the Members wrapper.

<!-- pagebreak -->

### Chapter 4 continued: types, async work and styling

**Types and interfaces. What:** compile-time data contracts. **Why:** catch invalid values early. **IRM excerpt**, member types:

```ts
export interface Member {
  id: string;
  name: string;
  category: Category;
  status: (typeof memberStatuses)[number];
  contactNumber?: string;
  address?: string;
  addedOn: string;
  updatedAt?: string;
}
```

**Try:** explain the optional question marks. Category comes from five approved values. A type is not runtime validation; unexpected network responses still need checks.

**Repository contract. What:** an interface describing data operations. **Why:** features need not know every transport detail. **IRM:** MemberRepository supports the real adapter and isolated test fixtures. **Try:** compare its save/page methods with apiMembers.ts. Do not invent another abstraction without a demonstrated need.

**Async/await. What:** wait for a promise's later result. **Why:** network replies take time. **IRM excerpt**, apiAnalytics.ts:

```ts
const r = await getSupabase().rpc("church_dashboard");
if (r.error || !r.data) throw new Error("Dashboard could not be loaded.");
```

**Try:** explain why failure must not become a fabricated zero. Await orders this function's work, not every concurrent request.

**Error handling. What:** detect failed or uncertain work and show an honest next step. **Why:** a lost response does not prove the write failed. **IRM:** GivingSaveError distinguishes conflict, denied, invalid and unconfirmed outcomes, retaining drafts. Writes are not automatically retried. **Try:** read apiGiving.ts before deciding whether a retry is safe.

**Tailwind and CSS. What:** utilities apply small styles; tokens name shared values. **Why:** consistent styling is easier to maintain. **IRM:** tailwind.config.js defines brand colors; styles.css and styles/admin.css contain substantial custom classes. This is not a utility-only app. **Try:** trace Button's btn class. On a practice branch, change a token while preserving keyboard, focus, loading and error states.

<!-- pagebreak -->

## Chapter 5: Supabase and database fundamentals

### Actual database relationships

```mermaid
flowchart LR
  A[auth.users] --> B[profiles via auth_user_id]
  C[member_categories] --> D[members via category_code]
  D --> E[service_attendance via member_id]
  F[services] --> E
  D --> G[giving_records via optional member_id]
  F --> G
  B --> H[audit_logs via actor_profile_id]
```

Arrows run from parent to dependent. A service has many attendance rows; a member attends many services. service_attendance joins them with a unique service/member pair. Giving links are optional. audit_logs.entity_id records a generic entity ID, not a declared foreign key to every business table.

| Public table | Important columns and purpose |
| --- | --- |
| members | id, full_name, category_code, status, added_on, contact_number, address, updated_at; church directory |
| member_categories | code primary key and display_name; five approved groups |
| services | id, service_date, service_time; unique date/time identity |
| service_attendance | id, service_id, member_id, is_present, updated_at |
| giving_records | id, giving_date, amount, giving_type, giving_method, optional member_id/service_id, updated_at |
| profiles | id, unique auth_user_id, display_name, is_active; admin approval, not directory membership |
| church_settings | Boolean singleton id, church_name, pastor, address, updated_at |
| audit_logs | actor_profile_id, action, entity_type/entity_id, operation_id, reason, change_details; protected history |

**Tables. What:** rows are records; columns are fields. Supabase provides identity/APIs around PostgreSQL. **Why:** durable records need central rules. **IRM:** Member uses name, but the row uses full_name. **Try:** find mapMember rather than assuming UI and SQL names match.

**Keys. What:** a primary key identifies a row; a foreign key references a parent. **Why:** relationships must stay valid. **IRM:** deleting members linked to attendance or Giving is restricted. **Try:** explain archive (status change) versus delete (row removal). Do not weaken a foreign key to make deletion succeed.

<!-- pagebreak -->

### Chapter 5 continued: queries, migrations and access

**CRUD. What:** create, read, update, delete. **Why:** these are basic record operations. **IRM:** Members uses direct table inserts/reads/updates and the guarded delete_member RPC. **Try:** trace one operation; not every save uses an RPC.

**SQL. What:** a language for relational data. **Why:** filter/summarize before sending records across the network. **IRM:** reports and groups aggregate in PostgreSQL. **Practice, read-only SQL on local or approved staging:**

```sql
select category_code, count(*) as member_count
from public.members
where status = 'active'
group by category_code
order by category_code;
```

**Try:** explain SELECT, FROM, WHERE, GROUP BY and ORDER BY. Missing categories have no matching rows. A privileged SQL editor can bypass browser restrictions; this query alone does not prove RLS.

**Migrations. What:** ordered timestamped schema changes. **Why:** environments need reproducible history. **IRM:** 20 files run from foundation through group summary. Later migrations expand member statuses to active/inactive/archived/visitor and add columns. **Try:** read the full sequence, then compare migration 014 with apiAttendance.ts. Never edit an applied shared migration; add a forward migration.

**Authentication/authorization. What:** prove identity / decide permission. **Why:** a valid password is not admin approval. **IRM:** auth.users identifies; profiles.is_active approves; private.system_operator designates management authority. **Try:** explain invite -> password setup/application acceptance -> separate activation. Ordinary admins cannot manage accounts.

**RLS and trusted RPCs. What:** row policies plus grants/function checks restrict access. **Why:** hiding a button is not security. **IRM:** eight public application tables have RLS. Private admin_invitations, admin_operations and system_operator are not browser-readable. Invitations/operator reference auth.users; admin_operations.actor references profiles.auth_user_id. Security-definer read RPCs check approval, qualify names and use an empty search_path. **Try:** test denial through the API too.

**Environment variables. What:** configuration per environment. **Why:** the build must connect to the intended backend. **IRM:** VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY initialize the client. VITE_ values are public browser configuration. **Try:** inspect .env.example, not private env files. Service-role secrets stay in the trusted function, never in browser code or Git.

<!-- pagebreak -->

## Chapter 6: Git, environments and deployment

**Environments. What:** separate places to run a version. **Why:** tests must not damage live records. **IRM:** Vercel hosts the built frontend; Supabase hosts the backend. **Try:** name both frontend URL and backend project before a hosted action.

| Environment | Meaning in this project |
| --- | --- |
| Local | Your computer; npm run dev. Can still change hosted data if configured that way. |
| Preview | A review deployment. Its backend is not automatically isolated. |
| Staging | Separate test Supabase project and owned fixtures; dev:staging pins it locally. |
| Production | Live church environment; requires reviewed schema, accounts, recovery and acceptance. |

**Git/GitHub. What:** local version history / shared repository and CI. **Why:** make changes reviewable and recoverable. **IRM:** .github/workflows/test.yml defines checks. **Practice:**

```sh
git status
git switch -c codex/learning-member-label
git diff
```

### Safe change-to-release workflow

1. Read the repository guides. Define a small numbered spec and observable outcome.
2. Work on a branch. Reproduce the issue with a failing test; make the smallest fix. Preserve loading, failure and keyboard behavior.
3. Run targeted and required full checks. Review complexity, correctness and relevant security boundaries.
4. Review changed AND new files. Stage only intended source/tests/migrations; never env files, real exports or staging artifacts. Commit, push and inspect GitHub CI.
5. For SQL changes, verify target/history and recovery readiness. Review dry run; apply approved forward migrations before the matching frontend. Regenerate schema types and rerun checks.
6. Vercel: import the repository, Vite, Node 24.x, npm ci, npm run build, output dist. Supply the intended Supabase browser variables. Record the deployed commit.
7. Configure exact /admin/setup and /admin/reset-password Supabase callbacks. Set USER_MANAGEMENT_ORIGIN and USER_MANAGEMENT_INVITE_REDIRECT in the Supabase function. Its current code supports one origin, not arbitrary previews.
8. Check deep-link refresh, sign-in, data, exports and sign-out on the hosted URL. Record evidence and a known-good frontend version.

vercel.json already rewrites /admin and its children and adds noindex/private headers. A green build is not full acceptance. A frontend rollback does not undo database migrations.

<!-- pagebreak -->

## Chapter 7: Testing, debugging and security

**Tests. What:** checks of observable results. **Why:** catch regressions after changes. **IRM:** several levels answer different questions. **Try:** choose the smallest reproducing test, then verify integration where necessary.

| Level / existing example | Proves / does not prove |
| --- | --- |
| Unit: src/features/members/memberValidation.test.ts | Validation rules, not browser submission |
| Component: src/features/members/MemberWorkflow.test.tsx | Rendered workflows with isolated dependencies, not hosted Auth |
| SQL: src/test/database/readPerformance.test.ts | Real migrations in PGlite, not real gateway/concurrent connections |
| Browser: e2e/core-workflows.spec.ts | Real app + local SQL behind fictional HTTP/Auth, not provider integration |
| Hosted: staging-e2e/anonymous.spec.ts | Real anonymous staging boundaries, not authenticated CRUD acceptance |

Local E2E blocks unexpected external traffic, uses fictional identities and owns port 4178. Do not point it at real Supabase or add real login tokens. Hosted tools are separate and require their scoped authorization.

### Debugging loop

1. Record route, action, expected value and actual result. Reproduce with fictional data.
2. Open browser developer tools. Read Console errors, without sharing secrets.
3. Network -> Fetch/XHR: inspect endpoint, request fields, status and sanitized response. RPC paths use /rest/v1/rpc/NAME. Do not copy tokens, cookies or invitation URLs into reports.
4. Trace service -> hook -> page. Distinguish validation, transport, stale revision and denied permission.
5. Add a failing regression check; fix the cause. Verify the test detects deliberately broken behavior, then restore the code and rerun.

| Symptom | First place to inspect |
| --- | --- |
| Denied after password setup | Accepted invitation vs active profile; exact account/environment |
| Missing env variable | .env.example names and build-time config; restart/redeploy |
| Old totals after save | Query keys, invalidation and cache epoch |
| Uncertain Giving save | GivingSaveError and server outcome; preserve draft, avoid blind retries |
| Hosted deep-link 404 | vercel.json and deployed version |
| Invitation goes to localhost | Auth URL allowlist and function redirect |

<!-- pagebreak -->

### Chapter 7 continued: security and recovery habits

**Security. What:** enforced boundaries, not just a login screen. **Why:** incoming requests are not trusted. **IRM:** AdminGuard controls navigation; SQL grants, RLS and approval checks protect records. **Try:** explain why editing a disabled button in DevTools must not grant operator authority.

| Existing safeguard | Meaning |
| --- | --- |
| Active approval + operator separation | Identity alone cannot read admin data or manage accounts |
| Private ledgers and constrained RPCs | No broad browser profile/operator/history writes |
| UI and database validation | Bypassing a form cannot make invalid records valid |
| Revision checks | Stale edits do not silently replace newer values |
| Unique keys / operation IDs | Duplicate services/presence and repeated commands are controlled |
| Protected audit writes | Required audit failure rolls back associated changes |
| Epoch guards + cache clearing | Late work cannot restore private data after logout |
| No automatic write retries | Uncertain outcomes do not authorize duplicate writes |
| Validated backups + confirmations | Restore/erase is deliberate and guarded |

### Areas still requiring evidence or improvement

- Full hosted acceptance: large-directory exports, mutation cache refreshes, active-session revocation and authenticated phone/desktop cases remain open in the handoff.
- Staging backup inspection listed no physical backups and PITR disabled. Docker was unavailable for schema dump. A scoped prior-function/ACL snapshot is not a full recoverable database backup.
- Vercel frontend release, production schema verification and hosted CI evidence remain pending in the recorded release handoff. Recheck current status before release.
- Approved-admin policy is password-only; MFA is not enforced by the current database policy. Stronger authentication needs a separately reviewed rollout.
- PDF download tests verify file/name/format, not every printed value or layout. Inspect export contents when changing them.

**Recovery. What:** restore the intended state from a recoverable copy. **Why:** an untested backup file is not a recovery plan. **IRM:** Settings application backup/merge/erase contracts are not complete Supabase Auth/database recovery. **Try:** on an approved isolated target, document included data, recovery owner and preservation of later writes. Never practice erase on shared data. Prefer reviewed forward schema corrections; restoring frontend assets cannot reverse SQL.

<!-- pagebreak -->

## Chapter 8: Practical developer exercises

Use a practice branch and fictional local fixtures. Do not change hosted schemas, real accounts or live records as an exercise.

### 1. Trace startup

**Objective:** bootstrapping. **Files:** src/main.tsx, src/app/AppProviders.tsx, src/App.tsx. **Do:** draw the nesting from createRoot to routes; explain the provider's position. **Expected:** locate the mount and shared cache without help.

### 2. Find a route's owner

**Objective:** distinguish wrappers from feature UI. **Files:** src/App.tsx, src/pages/Members.tsx, src/features/members/MembersPage.tsx. **Do:** trace /admin/members?group=Kidz. **Expected:** identify route, wrapper, shell and initialGroup prop.

### 3. Follow a shared control

**Objective:** props and conditional UI. **Files:** src/ui/Button.tsx, src/features/members/components/MemberForm.tsx. **Do:** predict loading/disabled/children behavior. Change a practice label locally, then revert. **Expected:** observe the change without losing keyboard or loading behavior.

### 4. Explain a submission

**Objective:** validation before saving. **Files:** src/features/members/components/MemberForm.tsx, src/features/members/memberValidation.ts. **Do:** use a one-character fictional name in a local test; trace resolver -> errors -> message. **Expected:** no save call and useful feedback.

### 5. Read a type contract

**Objective:** optional fields and allowed values. **Files:** src/features/members/types.ts, src/features/members/data/repository.types.ts. **Do:** describe both contracts; temporarily assign an invalid status, run typecheck and remove the edit. **Expected:** explain the compiler error and runtime validation distinction.

### 6. Trace a paged query

**Objective:** connect filters to server parameters. **Files:** src/features/members/MembersPage.tsx, src/services/apiMembers.ts. **Do:** locate querySearch and list_member_page args; inspect a fictional local request. **Expected:** explain why the displayed page is not a complete export.

<!-- pagebreak -->

### Chapter 8 continued: build independence

### 7. Run a SQL summary

**Objective:** aggregation/relationships. **Files:** supabase/migrations/20261110000100_member_foundation.sql, src/test/database/readPerformance.test.ts. **Do:** hand-count a small fixture, then run Chapter 5's read-only query locally or on approved staging. **Expected:** matching counts without changed records.

### 8. Investigate cache refresh

**Objective:** query lifecycle. **Files:** src/features/members/useMemberMutations.ts, src/services/queryClient.ts, src/features/members/queryWorkflow.test.tsx. **Do:** find invalidations and tests for late results after cache clearing. **Expected:** explain why one member edit affects multiple screens.

### 9. Reproduce a stale save

**Objective:** concurrency without draft loss. **Files:** src/services/apiGiving.ts, src/features/giving/types.ts, e2e/giving-conflicts.spec.ts. **Do:** read/run the existing stale-save scenario; identify expected/current revisions. **Expected:** draft retained and newer stored data unchanged.

### 10. Add one meaningful test

**Objective:** outcome-based testing. **Files:** src/features/members/memberValidation.test.ts, src/features/members/memberValidation.ts. **Do:** choose an uncovered boundary, predict the result, write a test, deliberately break the covered branch, observe failure and restore it. **Expected:** a test that detects incorrect behavior, not a duplicate assertion.

### 11. Make a reviewable Git change

**Objective:** small reversible work. **Files:** docs/AGENTS.md, docs/feature-workflow.md, package.json. **Do:** create a codex/ branch, make a practice documentation edit, inspect diff and stage only that file. **Expected:** explain working tree, staging area, commit and push. Preserve unrelated changes.

### 12. Verify hosted staging

**Objective:** deployment evidence. **Files:** vercel.json, .env.example, docs/specifications/improvements/015-release-handoff.spec.md. **Do:** identify commit, frontend origin and backend; review callbacks/function origin. With authorized staging access, check deep refresh, data and logout. **Expected:** dated evidence separating observations from pending production gates; no exposed tokens or private exports.

After each exercise ask: Which layer did I inspect? What must remain true? What evidence would convince someone else?

<!-- pagebreak -->

## Chapter 9: Personal learning roadmap

Start with six weeks at 3-4 focused hours per week. Take longer where necessary. Advance when you can meet the criterion without AI explaining every line.

| Stage | Objective | Activity | Completion criterion |
| --- | --- | --- | --- |
| 1. Familiarization | Map routes/responsibilities | Week 1: exercises 1-3; trace startup and one export | Draw the route-to-data path and locate files unaided |
| 2. React + TypeScript | Understand props, state, events, hooks and types | Week 2: exercises 4-6; explain form and query key | Make/test one small UI change with error/loading behavior |
| 3. Supabase + SQL | Relationships, CRUD, constraints and access | Week 3: exercises 7-9; compare row/UI types | Explain PK/FK, RPC vs direct access and stale-write denial |
| 4. Git + deployment | Reviewable versions and intended environments | Week 4: exercise 11; deployment handoff | Show the intended diff and frontend/backend/callback settings |
| 5. Testing + security | Reproduce and prove boundaries | Week 5: exercise 10; denial tests and local E2E | Write a meaningful red/green test and explain its limits |
| 6. Independent work | Own a small approved change | Week 6: one scoped task and exercise 12 | Present requirements, files, tests, risks and release evidence |

### A productive study session

- 10 minutes: predict a function's behavior before running it.
- 30 minutes: trace or change one small behavior using fictional data.
- 15 minutes: check the result and one failure path.
- 5 minutes: write what you learned and what remains unclear.

### Use AI as a reviewer, not your memory

Ask for an exact call path, evidence behind an assumption, or review of your own explanation against the files. Write your prediction first. Compare it with source, test and response. Do not accept a new abstraction, dependency or schema change unless you can explain why the existing mechanism is insufficient.

**Independent-feature checkpoint:** locate the right layer, describe its data shape, protect access/revisions, test success/failure/logout, inspect the diff and explain release order. This matters more than memorizing library APIs.

<!-- pagebreak -->

## Chapter 10: Developer quick reference

### Glossary and SQL reference

| Term | Plain meaning / IRM anchor |
| --- | --- |
| Component / props | Reusable UI / parent-supplied inputs; MemberForm |
| State / render | Remembered value / description of current UI |
| Hook / effect | React behavior / synchronization with outside work |
| JSX / TSX | UI syntax / TypeScript file supporting UI syntax |
| Type / interface | Compile-time data contract; Member |
| Promise / await | Later result / wait within an async function |
| Adapter / repository | Data-source translation / expected operations |
| Query / mutation | Read / change server data |
| Cache / invalidation | Saved response / mark it outdated |
| Debounce / pagination | Wait for input to settle / request a bounded page |
| Row / column | Database record / field |
| PK / FK | Unique identity / reference to a parent key |
| Constraint / transaction | Database rule / unit that commits or rolls back |
| RPC / RLS | Database function call / row-level access policy |
| Authentication / authorization | Who you are / what you may do |
| Revision / idempotency | Reject stale work / control repeated operation identity |
| Migration / generated type | Database change / TypeScript schema description |
| Branch / commit / push | Work line / saved snapshot / publish commits |
| Build / deployment | Compile assets / publish a version |
| CI / acceptance | Automated checks / actual-environment evidence |
| Recovery / rollback | Restore intended state / return a component version |

| SQL fragment | Purpose |
| --- | --- |
| SELECT ... FROM ... | Choose fields from a table |
| WHERE status = 'active' | Keep matching rows |
| JOIN ... ON ... | Connect related rows |
| COUNT(*) / SUM(amount) | Row count / numeric total |
| GROUP BY category_code | One summary per group |
| ORDER BY full_name, id | Stable result order |
| LIMIT 20 OFFSET 20 | Illustrative second page; actual features use RPC contracts |

<!-- pagebreak -->

### Chapter 10 continued: commands and debugging

Run from the repository root. PowerShell can use npm.cmd/npx.cmd if .ps1 is blocked. Do not run hosted writes merely because a command appears in documentation.

| Command | Purpose |
| --- | --- |
| npm ci | Exact lockfile install with Node 24.x |
| npm run dev | Local Vite using normal env configuration |
| npm run dev:staging | Guarded staging-pinned local frontend |
| npm test -- --maxWorkers=1 --reporter=verbose | Full local suite with reliable single-worker settings |
| npm run typecheck | Application and browser-test TypeScript |
| npm run typecheck:runtime | Trusted function TypeScript |
| npm run build | Build deployable dist output |
| npm run test:e2e | Fictional local Playwright suite; owns port 4178 |
| npm run test:e2e -- e2e/core-workflows.spec.ts | Selected core browser scenarios |
| npm run test:staging:browser | Real staging anonymous checks; needs staging config and free port 5173 |
| git status / git diff | Changed/new files / tracked edits |
| git switch -c codex/my-task | Create and switch branch |
| git add path/to/reviewed-file | Stage chosen path; replace illustrative path |
| git commit -m "Describe the change" | Save staged changes locally |
| git push -u origin YOUR_BRANCH | Publish branch; replace YOUR_BRANCH |

### Before asking someone to debug

Record route, action, expected/actual result, relevant file and sanitized status/error code. State local/staging/production. Preserve drafts after uncertain saves. Do not share request headers, passwords, tokens, invitation URLs, private member records or real-data exports.

### Source and evidence index

Primary sources: files in Chapters 2 and 5, the companion inventory, package.json, migrations and test configuration. Delivery rules: docs/AGENTS.md, docs/feature-workflow.md, docs/testing/e2e.md. Dated release evidence: docs/specifications/improvements/014-combined-verification.spec.md and docs/specifications/improvements/015-acceptance-results.md. Re-verify targets before release.

Optional official references: react.dev/learn; typescriptlang.org/docs; supabase.com/docs; postgresql.org/docs; vite.dev/guide; vercel.com/docs/frameworks/frontend/vite. These explain general tools. Project-specific claims in this guide come from the inspected source.

No application code, migration, authentication setting or deployment configuration was changed to create this guide.
