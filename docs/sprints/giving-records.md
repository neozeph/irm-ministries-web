# Sprint: workspace refinement and connected Giving

Completed November 11, 2026. [Acceptance contract](../specifications/admin/giving-records.spec.md).

## Delivered

- Removed the fixed AdminHeader and its component. Feature headings render within content. Sidebar owns a proportionate logo, existing collapse/drawer behavior, Public Website, local Sign Out and the active profile display name/initial. Sign-out retains private-cache clearing; Auth/account settings are unchanged.
- Central GroupTag/classes and red/blue/yellow/green/violet tokens identify Members, service roster and Groups consistently. Addresses truncate in the table and remain complete in responsive horizontal profiles. Profiles hide IDs and redundant status labels. Existing edit/archive/restore and portaled keyboard-accessible menus remain available; menu actions now include icons.
- Optional member contacts validate 11 digits beginning 09, format as 09XX-XXX-XXXX in forms/display and save digits as text. Compatible historical contacts normalize safely. Incompatible historical values remain stored until explicitly corrected; unchanged legacy values pass database updates. New/changed values are validated by a trigger.
- Giving uses actual Supabase receipts. Create/edit modal supports Date, searchable member or Anonymous, four approved types, positive two-decimal peso amounts and optional service selection. Selected services determine the date, enforced in PostgreSQL. Standalone giving retains the received date.
- Pencil edits populate the modal. Trash opens shared ConfirmationModal; cancellation never deletes. Confirmed changes refresh rows/summaries. Pending forms prevent dismissal/repeated submission. Safe inline errors retain drafts. Stable create IDs prevent repeated receipt creation, revisions reject stale edits/deletes, and private-cache epochs suppress late success after sign-out/account changes.
- Date-range filters default to the Manila calendar month; debounced name search includes Anonymous. Summaries cover all givers within the date range, independent of name search. Pledges remain in the table and total. PHP formatting uses the existing shared formatter.
- Shared Pagination serves server-filtered Members, Services and Giving pages with stable ordering and page reset/clamping. Giving selectors query up to 50 searchable options. Attendance roster and membership Reports retain shared client table pagination. The five fixed Groups cards and bounded dashboard lists need no artificial pagination. Full directory reads remain for workflows requiring it: overview/report aggregates, complete attendance rosters, group counts and explicit CSV exports; existing API reads are network-paged.

## Schema and preservation

Applied additive migrations `20261111000300_giving_records.sql` and `20261111000400_admin_listing_pages.sql` after embedded PostgreSQL tests and dry runs. No seeds, roles, vault or Auth configuration changes. Added giving_records, restricted FKs, indexes, active-admin-only RLS/read RPCs and narrowly scoped save/delete functions. Direct browser writes/deletes remain denied. Receipt operations and append-only audit snapshots succeed/fail together. Audit access stays restricted. This implements the owner's requested editable receipt register, not the earlier proposed posted accounting ledger or payments.

Read-only hosted verification: 3 members, 1 administrator profile, 1 Auth account, 1 service and 2 attendance rows preserved; 0 giving records. Giving RLS enabled, anonymous table/summary access denied, direct authenticated DELETE denied. Public database types regenerated. No hosted financial records were created for testing.

## Verification and next steps

119 tests across 42 files passed, covering existing workflows, Giving UI/API/database behavior, profile/sign-out, contact formatting, profile/address visibility, group mapping and server directory pagination. Strict TypeScript checks and the production build pass.

Isolated Chrome at 1440px/390px used fictional injected repositories and both production stylesheets: Giving table/modal, Members, full-address profile, Groups, collapsed sidebar and mobile drawer. No page-level horizontal overflow; one-line address truncation confirmed. Temporary review source was removed; screenshots remain ignored local artifacts.

Manual check: signed-in hosted browser flow for an actual authorized receipt (create, reload, edit, cancel deletion, confirm deletion only when intended), service-linked date and account profile/sign-out. Automated/local checks do not claim a real hosted financial write. Recovery/MFA/email HTTP 429 stays deferred. Dashboard/report financial analytics, payments and accounting are outside this sprint.
