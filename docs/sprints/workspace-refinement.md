# Workspace and member refinement

Completed November 11, 2026.

## Interface

- Fixed admin header with Anton section title and bottom border. ResizeObserver measures its height for content offset, including wrapped compact layouts. Workspace context removes duplicate feature-page titles. Existing DM Sans controls, semantic palette and spacing are retained.
- Members uses Group terminology while preserving database category codes and relationships. Forms and details support optional Contact Number/Address and Active/Inactive/Archived/Visitor. Dashboard/report status breakdowns and filters support the expanded statuses.
- Directory rows show deterministic group-colored initials, name, group, contact, address, status and actions without internal IDs. The connected directory's portal menu supports View, Edit, confirmed Delete, keyboard arrows/Home/End/Escape/Tab and dismissal outside/scroll/resize.
- Export CSV appears immediately before Add member. It fetches all current authorized members independently of visible filters, checks account-cache generation before downloading, and includes name/group/contact/address/status/date added. UTF-8 BOM, CRLF, quoting, escaped embedded quotes and formula-prefix neutralization support spreadsheet use. Filename includes the Manila date. Demo exports are disabled.

## Database

Migration `20261111000100_member_management.sql` adds nullable contact_number/address, bounded validation, four supported statuses, and the delete_member RPC. Existing member IDs/category codes/statuses were not rewritten. Generated public schema types were refreshed from the hosted schema.

Deletion requires current active administrator approval and an exact updated_at revision. Direct table DELETE remains denied. The RPC locks the member and couples deletion with an append-only member.deleted audit entry; failure rolls back both. Contact/address are excluded from deletion audit snapshots. No real member deletion was executed during verification. Accounts/profiles/Auth settings were not changed.

Dry run listed only this migration, with no seeds/roles/vault changes. Applied to the existing owner-supplied project ypkqhakxndqtmnfwdwqa. Hosted verification confirmed both columns, four-status constraint, authenticated RPC execute permission, anonymous RPC denial and direct authenticated DELETE denial. Aggregate counts before/after were identical: 3 members, 1 profile, 1 Auth user. No personal record contents were printed.

## Verification and remaining work

87 tests across 31 files pass; TypeScript and production build pass. New tests cover preserved rows, status/contact constraints, stale/inactive/anonymous delete denial, atomic audit rollback, menu-driven edits, confirmation/cancel deletion, actual-data export, CSV safety, initials and one workspace heading. Existing forms, modal behavior and connected workflows remain covered.

Manual browser verification remains: fixed-header/sidebar transitions and narrow viewport overlap; Anton loading; menu placement near viewport/table edges; CSV opening in Excel/LibreOffice (including phone prefixes); connected add/edit/status changes and confirmation cancellation. Use an approved disposable record for manual deletion testing, never an existing member. Privacy/retention/backup release gates still apply to expanded personal fields and downloaded CSV files. Authentication troubleshooting remains deferred.

Specification: [workspace refinement](../specifications/admin/workspace-refinement.spec.md).
