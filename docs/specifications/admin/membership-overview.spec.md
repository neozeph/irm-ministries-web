# Connected membership dashboard and reports

Scope: replace the production Dashboard and Reports routes' fictional membership summaries with authorized Members data. Authentication/password recovery are deferred and unchanged. No hosted configuration, schema, seed data, financial permissions, or new dependencies are needed.

## Dashboard

- Read through the same authorized repository and TanStack Query list key as Members. Never fall back to fixtures on errors.
- Show total, active, archived, and additions during the current Asia/Manila calendar month. Month additions include both statuses and refer to added_on, not account creation or current-month active membership.
- Show all five category counts split by active/archived, and the eight latest additions ordered by date then name/ID for stable ties. Each addition links to its connected detail page.
- Offer refresh and working Members/Reports shortcuts. Loading/errors must hide totals rather than treating unavailable data as zero. Empty data offers a directory action.
- Attendance and giving are not connected and must not appear as live metrics, activity, or totals. State this limitation explicitly.

## Membership reports

- Filter the authorized member list by category, status, and inclusive date-added range. Empty filters include all records. Validate the date range; an inverted range hides results and explains the correction.
- Show matching count, category totals, and active/archived counts derived from the same filtered set, plus a member table with detail links. All approved categories appear in unfiltered summaries, including zero counts.
- Describe the report as current membership filtered by date added, not historical category/status reporting. Offer reset and refresh. Do not enable exports or financial/attendance reporting.
- Keep query loading/error recovery, no-data, and no-matches states distinct. No personal data persistence beyond the existing in-memory Query cache.

## Verification

Write tests before implementation for arithmetic, Manila month boundaries, stable recent additions, inclusive filters, invalid range, loading/denial/retry, empty/matching resets, detail links, and shared-cache member updates. Preserve existing demo component tests and all member/auth/attendance behavior. Run the full suite, TypeScript and production build. Manual responsive/browser review remains pending with the owner.
