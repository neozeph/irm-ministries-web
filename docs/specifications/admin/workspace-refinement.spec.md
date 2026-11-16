# Workspace and member refinement

Owner-requested extension: a persistent Anton section heading replaces duplicate feature titles. Existing DM Sans controls/palette remain. Members uses Group terminology while retaining category_code database identity. Optional contact/address fields are bounded, existing values preserved, and statuses are active/inactive/archived/visitor. Dashboard/reports must not treat new statuses as archived.

Member rows show deterministic group-colored initials, name, group, contact, address and status; no IDs. Accessible three-dot menus offer View, Edit and confirmed Delete. Delete preserves account/profile data and records an atomic audit entry; direct table DELETE stays forbidden. Stale revisions and inactive admins cannot delete. Cancellation and request failure preserve the row.

Export CSV immediately precedes Add member. Export all current authorized database members after a fresh access check (not demo fixtures or stale filtered cache); quote all cells, double embedded quotes, CRLF rows, UTF-8 BOM, and neutralize spreadsheet formula prefixes. Include name/group/contact/address/status/date added; no internal IDs. Timestamp/date filename. Disable export in demonstration mode and while unavailable/busy. No authentication changes.

Tests: migration preserves rows; contact/status constraints; restricted revision-aware atomic deletion/audit; UI fields and statuses; initials/group consistency; menu keyboard/dismissal and confirmation; CSV special characters/formula safety; fixed header/one section heading; existing members/dashboard/reports/attendance regression. Hosted migration must be dry-run and verified before claiming new columns available.
