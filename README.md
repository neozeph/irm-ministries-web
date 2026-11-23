# IRM Ministries Website & ChMS

The public church website and private administrator workspace use React, Vite, TypeScript, and Supabase. Members, Groups, services/attendance, Giving, Dashboard, Reports, Settings, and User Management have connected implementations. Public check-in is outside the current release. Production remains HOLD pending the operational release gates in [the project overview](docs/PROJECT.md).

Local browser tests: [E2E setup and exact commands](docs/testing/e2e.md). Run `npm ci`, `npx playwright install chromium`, then `npm run test:e2e`. The suite uses fictional HTTP fixtures and blocks external requests. These tests do not establish hosted Supabase acceptance. Run `npm run dev:staging` only for the separately configured staging frontend.

`/admin/users` provides a private paged administrator list and System Operator management workflows. Ordinary active administrators have read-only account-list access; list emails are omitted. All active accounts retain existing church-record permissions. Connected account management requires the database migrations, trusted Edge Function, and operator bootstrap described in [the implementation handoff](docs/reports/USER_MANAGEMENT_IMPLEMENTATION.md). Deployment and acceptance history remains in [the project overview](docs/PROJECT.md) and linked reports.

The superseded demo screens have been retired. Production Members defaults to Supabase. Retained fictional repositories are explicitly injected by tests and are excluded from the production application.

## Project documentation

Documentation records product scope, connected features, and deployment evidence:

- [Project overview](docs/PROJECT.md)
- [Functional requirements](docs/REQUIREMENTS.md)
- [Visual design and current differences](docs/DESIGN.md)
- [Application architecture](docs/ARCHITECTURE.md)
- [Proposed database](docs/DATABASE.md)
- [Security approach](docs/SECURITY.md)
- [Administrator access specification](docs/ADMIN_ACCESS.md)

Project documentation is maintained in `docs/` as a single source of truth. It records the initial administrator-only scope and exactly one primary category per member.

Track cleanup and performance work in the [numbered improvement specs](docs/specifications/improvements/README.md). Specs include beginner explanations, acceptance checklists, verification evidence, and remaining deployment steps.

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

Dashboard and Reports use protected church analytics, Groups reads the authorized directory, and Members persists membership records. Attendance saves services and member presence through protected Supabase tables. Giving receipts and administrator account operations have separate protected APIs. See [application architecture](docs/ARCHITECTURE.md).

## Routes

- `/` — public landing page
- `/admin/login` — administrator sign-in
- `/admin` — dashboard
- `/admin/members`, `/admin/groups`, `/admin/attendance`, `/admin/giving`, `/admin/reports`, `/admin/settings`, `/admin/users`

## Important implementation status

Supabase Auth authenticates approved administrators and guards the admin subtree. Members, services/attendance, Giving, analytics, Settings, and account management have connected implementations. Real personal-data collection still requires privacy, retention, backup, and release approval. Historical acceptance reports distinguish local checks from completed and outstanding staging checks.

Release readiness is tracked in [the project overview](docs/PROJECT.md) and [production release plan](docs/setup/PRODUCTION_RELEASE_PLAN.md).

## Repository hygiene

Commit application source, public assets and font licenses, `docs/`, package manifests and lockfile, `.env.example`, and Supabase configuration plus future reviewed migrations.

Local AI tooling and installed skills (`.agents/`, `.claude/`, `.codex/`, `.opencode/`, `.impeccable/`), dependencies, build output, environment files, editor settings, deployment metadata, and Supabase caches are ignored. These local tools are optional and are not needed to install or build the application. Keep actual credentials out of committed files.

Before the first commit, review `git status --short` and `git add --dry-run .`. Ignore rules do not remove files already tracked by Git.

## Frontend tests

- `npm test`: run component and interaction tests once.
- `npm run test:watch`: watch tests during development.
- `npm run typecheck`: TypeScript validation.

Vitest, React Testing Library, user-event, jest-dom, and jsdom support test-first development. See [testing strategy](docs/testing/strategy.md), [browser testing](docs/testing/e2e.md), and feature specifications in `docs/specifications/admin/`. Lint is not configured.

## Test fixtures

Retained member records and their in-memory repository live in `src/test/fixtures/`. Member interaction tests inject that repository explicitly. Browser tests use fictional HTTP responses under `e2e/`. No production module imports these fixtures, and no fixture is seeded into hosted Supabase.

Earlier prototype specifications and sprint reports remain as historical evidence, not current feature descriptions.

## Initial Supabase database

The protected administrator/member schema and additive Services/attendance migration are deployed. See [Supabase setup](docs/setup/SUPABASE.md) and [attendance deployment evidence](docs/sprints/service-attendance.md). Database tests use embedded PostgreSQL and never require real project credentials.

## Administrator login

Use `/admin/login` to sign in with an approved active account. The owner requested password-only login; MFA is not mandatory. `/admin/setup` handles invitation password setup. The `/admin` subtree checks the Auth user and current approval before rendering. Password recovery is available through `/admin/forgot-password` and `/admin/reset-password`; staging evidence and limitations are linked from the project overview.

## Connected Members

`/admin/members` now reads and saves through the authenticated Supabase adapter. Dashboard, Groups and membership Reports share the live directory; Attendance joins it with service-specific presence. Giving uses a separate protected receipt register. Saves persist, and edits/archival check the record revision to avoid silent overwrites. If a write cannot be confirmed, reload before retrying. Do not collect real personal information until release/privacy approval; no demonstration fixtures are seeded into the hosted database.

### Member details and service attendance

Connected directory View links open `/admin/members/:memberId`; edits and archive/restore are available there. Attendance supports Date/Time-only service creation and `/admin/attendance/:serviceId` for registered-member checkboxes that save automatically. Missing records mean absent; each service has independent attendance. Public check-in is removed from the current release. See [attendance specification](docs/specifications/admin/service-attendance.spec.md).

## Application workflow

The project now uses a Wild Oasis-style feature architecture with TanStack Query for asynchronous state, React Hook Form for feature forms, and React Hot Toast for feedback. Route boundaries live in `src/pages/`, workflows/hooks in `src/features/`, Supabase APIs in `src/services/`, reusable controls in `src/ui/`, and helpers in `src/utils/`. See [architecture](docs/ARCHITECTURE.md) for the development sequence and private-cache policy. The source changes preserve the existing TypeScript/Tailwind stack and routes.

## Connected Giving and workspace refinement

Giving supports service-linked or standalone receipts, member/Anonymous givers, the four approved types, exact peso amounts, edit/delete confirmation and date-period summaries. Members, Services and Giving use server pagination. The sidebar now owns branding/profile/public navigation/sign-out; pages own their headings. See [sprint delivery and remaining hosted browser checks](docs/sprints/giving-records.md).
