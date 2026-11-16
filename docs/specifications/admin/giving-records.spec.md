# Giving records and workspace refinement

The sidebar owns branding, collapse, public-site navigation, sign-out and the approved profile display name. Pages own their headings; no fixed header. Compact navigation remains a focus-managed drawer.

Group tokens: Kababaihan red, Kalalakihan blue, YMO yellow, YWAP green, Kidz violet. Members table addresses truncate; profile addresses remain complete. Optional mobile contacts accept exactly 11 digits beginning 09, store digits only, display 09XX-XXX-XXXX. Normalize compatible legacy values only; retain incompatible historical values until explicitly corrected.

Giving is an administrator-managed receipt register, not a payment processor or accounting ledger. The owner explicitly requests editable/deletable records. Add a separate giving_records table; never reinterpret fictional transactions as real receipts. Preserve audit snapshots transactionally on create/update/delete. No public access. Current active administrator approval authorizes the requested register; no new roles or Auth changes.

Required receipt date, optional service and member (null means Anonymous), Tithe/Offering/Love Gift/Pledge, amount >0 with two decimal precision. Standalone receipts are permitted because the brief requires a date and service selection only where applicable. A linked service determines the receipt date; a database trigger rejects conflicting dates. Changing that date requires changing/unlinking the service. Foreign keys restrict silent loss of member/service references. Revision checks prevent stale edits/deletes; a client-generated receipt ID makes repeated create requests idempotent.

Use an active-admin-only RPC to page/filter records and compute exact period totals in PostgreSQL. Name search includes Anonymous; date filtering supports an inclusive range, initially the current Manila month. All four summaries follow the date range, independent of name search; labels identify the period. Server page size 10; stable date/created_at/id order, reset filters to page 1, clamp pages after deletion. Searchable member/service options use bounded server queries. Members and Services lists use server pages; directory aggregates and complete attendance rosters retain paged network reads and client table pagination. Groups has exactly five fixed cards; no artificial pagination.

Tests: layout/no header/profile/signout/collapse/drawer; central colors/contact validation; member details and menus; giving validation, anonymous/member/service selection, CRUD confirmation, summaries, filters/pagination, failure and cache clearing; database RLS, FK/date/precision, revisions, audit coupling and preservation. Run all tests, TypeScript/build and desktop/mobile review. Hosted migration requires a clean preflight/dry run; do not create financial test records in the hosted project.

## Date-only giving form and responsive summary — November 12, 2026

The giving form no longer loads or displays service options. Date is editable and new receipts have no service association. Existing receipts preserve their historical service ID when the date is unchanged; saving a changed date clears that association so the server retains the entered giving date. Member options keep the selected giver during asynchronous refresh. Method, type, precision validation, revisions, failure handling and duplicate-submit protection remain.

Summary cards reuse light giving-type colors. Mobile metrics are square, arranged in two columns, and abbreviate thousands/millions; desktop shows full currency. Date bounds and the clear icon stay on one line on phone/tablet widths, with search above. Manual refresh is removed; errors retain Retry. No migration is needed.
