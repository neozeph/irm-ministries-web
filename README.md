# IRM Ministries Website & ChMS

Staging, November 15: [P3-06 acceptance evidence](docs/reports/P3_06_STAGING_ACCEPTANCE.md) covers real User Management checks on the separate staging project. Successful live resend and PM sign-off remain pending. Production remains HOLD. Run `npm run dev:staging` for its guarded local frontend; existing-project configuration is unchanged.

Local browser tests: [E2E setup and exact commands](docs/testing/e2e.md). Run `npm ci`, `npx playwright install chromium`, then `npm run test:e2e`. The suite uses fictional HTTP fixtures and blocks external requests. UM-01 is locally implemented, pending isolated staging acceptance. See [P3-01 verification report](docs/reports/P3_01_E2E_TESTING_FOUNDATION.md).

User Management — November 15, 2026: local `/admin/users` provides a private paged administrator list and System Operator management workflows. It requires the reviewed pending migration 009, separately configured trusted Edge Function and operator bootstrap before connected use. Ordinary active admins have read-only list access; list emails are omitted. All active accounts retain full existing admin permissions. No roles/MFA changes or remote rollout. [Implementation and configuration handoff](docs/reports/USER_MANAGEMENT_IMPLEMENTATION.md). Production remains HOLD; older priority-only notes below describe the earlier stage.

Current scope — November 14, 2026: public check-in is removed; `/attendance` uses the homepage fallback. Administrator attendance and visitor-registration analytics remain. User Management is the next core priority, pending approved invitation and permission policy. Public content management remains separate. See [P1-03 roadmap and architecture proposal](docs/reports/P1_03_CHECKIN_REMOVAL_USER_MANAGEMENT.md). Production remains HOLD.

**Revision II database update:** migrations 005?007 are applied after explicit user approval; hosted schema types are regenerated and the local Dashboard/Reports/Settings contracts are available. Existing accounts and records were preserved. No frontend deployment or hosted restore/erase was performed. [Execution record](docs/setup/REVISION_II_DEPLOYMENT.md).

React + Vite + TypeScript starter for the IRM Ministries public website and private administration dashboard.

## Project documentation

Documentation distinguishes connected application features, demonstration modules, and proposed storage:

- [Project overview](docs/PROJECT.md)
- [Functional requirements](docs/REQUIREMENTS.md)
- [Visual design and current differences](docs/DESIGN.md)
- [Application architecture](docs/ARCHITECTURE.md)
- [Proposed database](docs/DATABASE.md)
- [Security approach](docs/SECURITY.md)
- [Administrator access specification](docs/ADMIN_ACCESS.md)

Project documentation is maintained in `docs/` as a single source of truth. It records the initial administrator-only scope and exactly one primary category per member.

## Prerequisites

- Node.js 24.x and its bundled npm. Verified with Node.js 24.21.0 and npm 11.19.0.
- Supabase project URL and publishable key for administrator login, Members, Dashboard, membership Reports and service attendance. Giving receipts are connected.

The installed Supabase SDK requires Node.js 22 or newer; this project supports Node.js 24.x, as declared in `package.json`.

## Install

```bash
npm ci
```

On Windows PowerShell, use `npm.cmd` if execution policy blocks `npm.ps1`.

## Environment setup

Copy `.env.example` to `.env.local` (PowerShell: `Copy-Item .env.example .env.local`; macOS/Linux: `cp .env.example .env.local`). Preserve an existing `.env.local` instead of overwriting it.

Replace the placeholders with your Supabase project settings:

- `VITE_SUPABASE_URL`: your project's HTTPS URL.
- `VITE_SUPABASE_PUBLISHABLE_KEY`: your project's publishable key.

Variables prefixed with `VITE_` can be included in browser code. Never use a secret or service-role key. `.env.local` and other real `.env` files are Git-ignored; `.env.example` is retained for setup documentation.

Restart the development server after changing environment variables. The Supabase client initializes lazily and reports missing configuration safely when connected features need it. Public pages can render without this configuration.

## Development

```bash
npm run dev
```

Open the URL printed by Vite (usually http://localhost:5173).

## Build

```bash
npm run build
npm run preview
```

The build runs TypeScript validation followed by a Vite production build into `dist/`. Preview serves that build locally.

To validate TypeScript separately:

```bash
npx --no-install tsc --noEmit --incremental false
```

ESLint is not configured in this project.

## Design and church assets

The public homepage and administrative workspace share the visual system in [docs/DESIGN.md](docs/DESIGN.md). Product scope is recorded in [docs/PROJECT.md](docs/PROJECT.md).

- Replace `public/images/irm-logo.png` with the approved church logo.
- Replace `public/images/church-hero.png` with the approved church photograph. The complete photograph is contained on a sand background to preserve the building; a landscape image can use more of the available width.
- Both images have graceful fallbacks when missing. The original supplied files in `public/` are retained.
- Approved public navigation, core values, and schedules are maintained in `src/content/publicContent.ts`; section components live in `src/components/sections/`. The landing brief supplies the mission, vision, location, and official Facebook link. Street address, phone, email, leadership, and event announcements remain unconfirmed.
- PT Serif and DM Sans are served locally from `public/fonts/`; their font licenses are included there. No external font request is needed at runtime.

Dashboard, Members, Groups and membership Reports use authorized Supabase member records. Attendance saves services and member presence through protected Supabase tables. Giving receipts are protected Supabase records; user management remains planned. See [service attendance delivery and verification](docs/sprints/service-attendance.md).

## Routes

- `/` — public landing page
- `/admin/login` — admin login prototype
- `/admin` — dashboard
- `/admin/members`, `/admin/groups`, `/admin/attendance`, `/admin/giving`, `/admin/reports`, `/admin/settings`, `/admin/users`

## Important implementation status

Supabase Auth authenticates approved administrators and guards the admin subtree. Members persists through the protected directory schema; Dashboard, Groups and Reports share that directory. Service attendance persists through the additive Services/attendance schema. Giving receipts persist through protected administrator operations. Real personal-data collection still requires privacy/retention/backup and release approval. Password recovery/email rate-limit troubleshooting is deferred; no authentication changes are part of this sprint.

Next: verify service attendance in an authenticated hosted browser session and complete privacy, retention, backup and release checks.

## Repository hygiene

Commit application source, public assets and font licenses, `docs/`, package manifests and lockfile, `.env.example`, and Supabase configuration plus future reviewed migrations.

Local AI tooling and installed skills (`.agents/`, `.claude/`, `.codex/`, `.opencode/`, `.impeccable/`), dependencies, build output, environment files, editor settings, deployment metadata, and Supabase caches are ignored. These local tools are optional and are not needed to install or build the application. Keep actual credentials out of committed files.

Before the first commit, review `git status --short` and `git add --dry-run .`. Ignore rules do not remove files already tracked by Git.

## Frontend tests

- `npm test`: run component and interaction tests once.
- `npm run test:watch`: watch tests during development.
- `npm run typecheck`: TypeScript validation.

Vitest 5, React Testing Library, user-event, jest-dom, and jsdom support test-first development. Vite was upgraded to 6.4.4 to use patched testing tooling; React and routing are unchanged. See [testing strategy](docs/testing/strategy.md) and [admin shell specification](docs/specifications/admin/shell.spec.md). All six admin features have dedicated folders and demonstration interfaces; see their specifications in `docs/specifications/admin/`. Lint is not configured.

## Admin demonstration data

Fictional records live in `src/mocks/fixtures/churchDemo.ts`. Feature-owned repositories under `src/features/*/data/` return isolated copies; no fixture is written to Supabase or browser storage. Legacy demo dashboard, reports and attendance retain these fixtures for isolated tests; production routes use connected repositories. Draft contributions are excluded from posted totals, and PHP/funds are illustrative only. Settings uses approved public content without simulated security switches.

### Members sprint prototype

Members supports Add, Edit, Archive, and Restore using fictional in-memory records. IDs remain stable, and other feature repositories read current member snapshots after navigation. Reloading the browser restores fixtures. No data is persisted or sent to Supabase; use fictional information only. See [Sprint 1](docs/specifications/admin/members-sprint-1.spec.md).

## Initial Supabase database

The protected administrator/member schema and additive Services/attendance migration are deployed. See [Supabase setup](docs/setup/SUPABASE.md) and [attendance deployment evidence](docs/sprints/service-attendance.md). Database tests use embedded PostgreSQL and never require real project credentials.

## Administrator login

Use `/admin/login` to sign in with an approved active account. The owner requested password-only login; MFA is not mandatory. `/admin/setup` handles the invitation password setup. The `/admin` subtree now checks the Auth user and current approval before rendering. Members and service attendance persist through authorized Supabase requests. Password recovery troubleshooting remains deferred.

## Connected Members

`/admin/members` now reads and saves through the authenticated Supabase adapter. Dashboard, Groups and membership Reports share the live directory; Attendance joins it with service-specific presence. Giving uses a separate protected receipt register. Saves persist, and edits/archival check the record revision to avoid silent overwrites. If a write cannot be confirmed, reload before retrying. Do not collect real personal information until release/privacy approval; no demonstration fixtures are seeded into the hosted database.

### Member details and service attendance

Connected directory View links open `/admin/members/:memberId`; edits and archive/restore are available there. Attendance supports Date/Time-only service creation and `/admin/attendance/:serviceId` for registered-member checkboxes that save automatically. Missing records mean absent; each service has independent attendance. Public check-in is removed from the current release. See [attendance specification](docs/specifications/admin/service-attendance.spec.md).

## Application workflow

The project now uses a Wild Oasis-style feature architecture with TanStack Query for asynchronous state, React Hook Form for feature forms, and React Hot Toast for feedback. Route boundaries live in `src/pages/`, workflows/hooks in `src/features/`, Supabase APIs in `src/services/`, reusable controls in `src/ui/`, and helpers in `src/utils/`. See [architecture](docs/ARCHITECTURE.md) for the development sequence and private-cache policy. The source changes preserve the existing TypeScript/Tailwind stack and routes.

## Connected Giving and workspace refinement

Giving supports service-linked or standalone receipts, member/Anonymous givers, the four approved types, exact peso amounts, edit/delete confirmation and date-period summaries. Members, Services and Giving use server pagination. The sidebar now owns branding/profile/public navigation/sign-out; pages own their headings. See [sprint delivery and remaining hosted browser checks](docs/sprints/giving-records.md).
