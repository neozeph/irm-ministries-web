# Revision III delivery � November 12, 2026

Initial local implementation was ready for staging review. The subsequently authorized hosted migration is recorded below; this supersedes the initial unapplied-migration notes. No frontend deployment, business-record edit, or authentication change was performed.

## Changes and files

- `tailwind.config.js`: jade primary/dark/inverse/link/information tokens and matching hover/active ramp; ivory, sand, gold and neutral colors retained.
- `src/styles/admin.css`, `src/styles.css`: welcome-button hover contrast, 44px metric icons, rounded rectangular member/profile initials, compact responsive recent-member grid, stretched dashboard panels, chart grid/spacing and reduced-motion bar animation.
- `src/features/dashboard/ChurchDashboard.tsx`: latest-Sunday metric and explicit no-service/no-record messages, honest attendance empty state, paired panel styling.
- `src/ui/Charts.tsx`: shared rounded integer scale, spaced baseline bars, member Y-axis/grid, smooth giving curve, PHP Y-axis/grid, jade gradient area, zero-giving explanation. Existing React/CSS/SVG implementation retained; no dependency added.
- `src/features/reports/analyticsTypes.ts`, `src/services/apiAnalytics.ts`: nullable latest-Sunday contract, attendance row counts, and schema compatibility guard. An older RPC response produces the existing retry/error state rather than labeling weekly totals as Sunday attendance.
- `supabase/migrations/20261112000800_dashboard_refinements.sql`: additive replacement of `church_dashboard`; existing administrator authorization and execution grants preserved.
- `docs/specifications/admin/dashboard.spec.md`, `docs/DESIGN.md`: acceptance contract and current visual decisions.

## Data contract

The RPC selects the latest Sunday strictly before today's Asia/Manila date, ordered by date/time/id. The schema has no service end time, so a service is treated as completed after its calendar day ends. No qualifying service returns null; an existing service exposes both attendance-row count and present-member count. Absent rows do not count as present. Future service starts are excluded from the eight-service trend.

Recent Members selects ten records ordered by creation timestamp descending and id. The giving series retains its database sums over the current Manila month and preceding five months, zero filling missing months; aggregate ordering is now explicit. No fictional fallback counts were introduced.

## Verification

- Full suite: 53 files, 241 tests pass (`npm.cmd test -- --configLoader runner`).
- New `src/test/database/revisionIII.test.ts`: all migrations applied only in an isolated PGlite database; no services, service without rows, multiple present/absent rows, recorded zero attendance, Sunday selection, future-service exclusion, newest ten members, six-month totals, zero months and chronological ordering.
- New `src/ui/Charts.test.tsx`: integer scale, exact bar height/value, dedicated empty state, continuous zero month and gradient definition.
- Updated `src/features/reports/RevisionII.test.tsx`: Sunday missing-service/missing-record messages and ten shared member avatars, alongside existing navigation/member-modal behavior.
- `npm.cmd run typecheck`: passes.
- `npm.cmd run build -- --configLoader runner`: passes (TypeScript project build and Vite production build).
- `git diff --check`: passes; Git reports existing LF/CRLF normalization notices.
- Lint: not run; the repository has no lint script or lint configuration. No lint pass is claimed.

The runner config loader avoids an esbuild parent-directory access restriction in this Windows sandbox. No permission escalation was needed.

## Pending verification and limits

Rendered browser verification and connected staging verification were not completed. DOM tests do not prove equal rendered panel heights, responsive geometry, hover contrast, or reduced-motion behavior. Check populated, fewer-than-ten, empty, long-name, loading and error states at desktop, tablet and phone widths, including keyboard focus, bar animation and reduced motion.

Apply migration 008 only to an authorized staging database with prerequisite migrations 001�007, then verify the RPC through an administrator session before releasing this frontend. This work did not apply hosted migrations. The frontend intentionally rejects the old dashboard contract.

Design tooling reported an existing stale design sidecar and a surface brief pointing to the removed `src/pages/admin/Dashboard.tsx`; those artifacts were left unchanged because repairing them is outside this revision.

## Authorized follow-up ? reference styling and hosted migration

The user explicitly requested reference-inspired chart refinements, member status instead of group, professional hover feedback, and application of the migration to fix dashboard loading.

- Recent Members now shows the saved status via shared StatusBadge. The RPC includes members.status; the avatar receives the actual status rather than a fixed active value. Group remains internal for existing avatar color mapping.
- Bars have restrained highlighted tops/side detail and hover/focus feedback. Giving points enlarge on hover/focus and expose named PHP values. Member links and monthly values use quiet hover/focus surfaces. Reduced motion suppresses transitions. Existing jade theme and two-column member layout are retained.
- Dry run against configured project irm-minitries-cupang (ypkqhakxndqtmnfwdwqa, production) listed exactly migration 008, no seeds or roles. User authorization extended the earlier local-only scope to this dashboard migration.
- Applied 20261112000800_dashboard_refinements.sql successfully. This migration is now immutable; use a forward migration for future SQL changes. SHA-256: 4313BBB2E42EF85084AFA427EEDAA0117B2A89B8B2C19F05DB52AB7EAEDA9700.
- Hosted administrator-role RPC check passed: dashboard_loaded=true, latest_sunday_contract=true, member_status_contract=true, giving_months=6, recent_members=10. Verification used BEGIN READ ONLY, a transaction-local existing administrator claim/role, and ROLLBACK; no personal records were returned. This verifies SQL-role behavior, not an actual signed-in browser session. Script: supabase/operations/revision_iii_dashboard_verify.sql.
- Final full suite: 241 tests across 53 files passed. Typecheck and production build passed. Lint remains unavailable; rendered visual and signed-in browser verification remain pending.
- No frontend deployment, Auth configuration change, restore/erase invocation, or business data edit occurred. Refresh the local dashboard to retry against the updated RPC.
