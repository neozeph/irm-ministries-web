# IRM Ministries Website & ChMS

React + Vite + TypeScript starter for the IRM Ministries public website and private administration dashboard.

## Project documentation

Task 004B documentation distinguishes the current frontend prototype from planned features and proposed storage:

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
- Supabase project URL and publishable key when using the Supabase client. The current UI remains a local prototype.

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

Restart the development server after changing environment variables. If the Supabase client is imported without either required value, it reports the missing variable names and setup instructions. The current pages do not import this client or connect to Supabase.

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
- Public church information is currently maintained in `src/pages/Home.tsx`. Ministry names, schedules, location, events, contact information and social links await church confirmation.
- PT Serif and DM Sans are served locally from `public/fonts/`; their font licenses are included there. No external font request is needed at runtime.

Dashboard values are unavailable, not zero. There is no mock financial chart or giving figure. Fellowship groups and user management are labelled as planned and have no links until their routes exist. The existing management routes remain frontend placeholders.

## Routes

- `/` — public landing page
- `/attendance` — visitor/member attendance form prototype
- `/admin/login` — admin login prototype
- `/admin` — dashboard
- `/admin/members`, `/admin/attendance`, `/admin/giving`, `/admin/reports`, `/admin/settings`

## Important implementation status

This is a frontend foundation prototype. It uses illustrative content and local UI state only. It is NOT connected to Supabase, does not authenticate users, does not persist attendance, and does not enforce permissions or RLS. Do not use it to collect real church or visitor information.

Next: create Supabase project, implement SQL migrations/RLS, authentication, trusted attendance endpoints, and replace all sample UI with authorized database queries.

## Repository hygiene

Commit application source, public assets and font licenses, `docs/`, package manifests and lockfile, `.env.example`, and Supabase configuration plus future reviewed migrations.

Local AI tooling and installed skills (`.agents/`, `.claude/`, `.codex/`, `.opencode/`, `.impeccable/`), dependencies, build output, environment files, editor settings, deployment metadata, and Supabase caches are ignored. These local tools are optional and are not needed to install or build the application. Keep actual credentials out of committed files.

Before the first commit, review `git status --short` and `git add --dry-run .`. Ignore rules do not remove files already tracked by Git.
