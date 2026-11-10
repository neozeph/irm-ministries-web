# Application architecture

Status: **Frontend foundation implemented; backend integration and deployment planned.**

## Technology responsibilities

| Technology | Purpose and current state |
| --- | --- |
| React + TypeScript | Existing page and component code, with type checking |
| Vite | Existing development server and production build tooling |
| React Router | Existing public and admin routes |
| Tailwind CSS | Installed and configured through PostCSS; current appearance primarily uses custom `src/styles.css` rules |
| shadcn/ui | Requested component option; no integration or components found in the inspected project; adoption pending approval |
| Supabase | Client module and local CLI configuration exist; pages do not make Supabase calls |
| PostgreSQL | Planned database behind Supabase; hosted schema not inspected |
| Supabase Auth | Planned invite-only administrator authentication |
| Supabase Storage | Optional future storage for managed images/documents; not currently used |
| Vercel | Intended frontend deployment; deployment/domain configuration not verified and no `vercel.json` found |

## Current structure

```text
src/
  main.tsx              React entry point and browser router
  App.tsx               Route definitions
  pages/                Home, Attendance, Login
  pages/admin/          Dashboard and generic module placeholders
  layouts/              AdminLayout
  components/           Brand and EmptyState
  lib/supabase.ts       Supabase client, currently unused by pages
  styles.css            Shared styles and responsive rules
public/                 Logo, church photograph, and local fonts
supabase/config.toml    Local Supabase CLI settings
docs/                   Project documentation
```

No SQL migrations, generated database types, or backend functions were found. Local CLI settings do not prove that a hosted project has matching configuration.

## Intended communication

The next proposed milestone is detailed in the [administrator access specification](ADMIN_ACCESS.md). It separates session/navigation handling, database authorization, and trusted provisioning; it also lists proposed Auth routes, affected modules, pending owner decisions, and direct API acceptance tests. No Auth route guard or backend operation has been added by that specification.

The browser will use the Supabase JavaScript client over HTTPS. Auth identifies the administrator; database Row Level Security (RLS) checks which records the caller may access. A publishable key identifies the project and is expected in browser configuration. Privileged credentials stay server-side.

Public check-in should use a validated, rate-limited server endpoint that writes only to the submission queue. Administrative account invitations also require trusted server-side handling. These endpoints are planned, not present.

```mermaid
flowchart TD
    User[Visitor or invited administrator] --> Frontend[React frontend on Vercel - planned hosting]
    Frontend -->|Planned sign-in| Auth[Supabase Auth]
    Frontend -->|Planned authorized data requests| API[Supabase Data API and RLS]
    Frontend -->|Planned public check-in| Intake[Validated server endpoint]
    API --> DB[(PostgreSQL)]
    Intake -->|Submission queue only| DB
    Frontend -. Optional future uploads .-> Storage[Supabase Storage]
```

The diagram describes the target architecture, not working connections. Current assets are served from `public/`, and check-in data stays in page state.

## Deployment considerations

Use Vite's build output on Vercel, configure browser-route fallback, and verify direct access to nested routes. Configure approved production URLs for Auth recovery and invitations. Keep environment values out of documentation and source control. No deployment or configuration change is authorized by this document.

See [Requirements](REQUIREMENTS.md) for route status, [Database](DATABASE.md) for proposed storage, and [Security](SECURITY.md) for access rules.

## Frontend component foundation

Administrator provisioning is deferred. Dedicated Members, AttendanceManagement, Giving, Reports, and Settings pages now compose shared WorkspacePage and RecordsPanel components. Shared Button, TextField, Notice, and PageHeader primitives live in `src/components/ui/`. Login uses these primitives; TextField links labels and optional descriptions to unique input IDs. Existing routes and design tokens are preserved. Routes point directly to dedicated page components; the unused ModulePage compatibility wrapper was removed. Business records, authentication, and database operations remain planned.
