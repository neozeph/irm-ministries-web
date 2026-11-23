# Vercel hosting setup

Prepared November 20, 2026. Configuration is local only. Production deployment remains gated by [the release plan](PRODUCTION_RELEASE_PLAN.md).

## Project settings

Use the repository root, Vite framework, Node **24.x**, install command `npm ci`, build command `npm run build` and output directory `dist`. The root `vercel.json` supplies the build settings, admin SPA rewrites and admin response headers. Select Node 24.x in Vercel to match `package.json`.

The root page and assets use normal static serving. `/admin` and `/admin/*` serve the SPA so direct links and refreshes work. These routes request no indexing and no response caching. This does not replace authentication or Supabase authorization. Arbitrary missing asset paths are not intentionally rewritten to HTML.

## Environment separation

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the appropriate Vercel environment. Never set service-role, SMTP or server secrets as frontend variables.

- Preview: use disposable staging, never the production database.
- Production: use the independently verified production project only after the release gates pass.
- Frontend variables are embedded during build. Changing them requires rebuilding.

Connecting/importing a Git repository can start a deployment. Do not click the initial Deploy action until its environment and target are reviewed. Agree how automatic deployments from the production branch will be controlled before connecting ongoing pushes. A Vercel build must not be treated as proof that GitHub Actions passed for its commit.

## Origin and authentication

Record the stable HTTPS project URL before configuring Supabase Site URL, allowed callbacks, `USER_MANAGEMENT_ORIGIN` and `USER_MANAGEMENT_INVITE_REDIRECT`. The invitation redirect must be the same origin's `/admin/setup`. Check password recovery callbacks against the app's actual reset flow. Configure secrets privately in Supabase, not Vercel's browser environment.

A changing preview hostname does not automatically match the function's single allowed origin. Use an agreed stable staging origin and explicit callback configuration before testing invitation/recovery there. Avoid broad production callback wildcards. Existing localhost staging settings remain separate.

## Hosted acceptance after an approved deployment

1. Record deployment URL, commit SHA and target environment without secret values.
2. Verify HTTPS, homepage assets and direct refreshes on `/admin/login`, `/admin/setup`, `/admin/reset-password` and `/admin/users`.
3. Inspect actual response headers for `/admin` and a nested admin route: `X-Robots-Tag: noindex, nofollow` and private/no-store caching. Check missing assets are not returning the application shell.
4. Confirm anonymous users cannot read private data. Have the user perform password entry privately for approved authenticated checks.
5. Verify CORS, invitation and recovery only with separately approved controlled accounts and mailbox actions. Do not migrate, activate accounts or write production sample data as part of hosting setup.

Local build success does not validate Vercel's live routing, headers, environment scoping or Auth configuration. Those remain hosted acceptance checks. Domain-specific canonical URLs and sitemap remain pending the chosen public address.

References: [Vercel Vite deployment](https://vercel.com/docs/frameworks/frontend/vite), [configuration](https://vercel.com/docs/project-configuration/vercel-json), [cache headers](https://vercel.com/docs/caching/cache-control-headers).
