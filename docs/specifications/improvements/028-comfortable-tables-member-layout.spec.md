# 028: Comfortable rows and member layout

November 29, 2026. Owner requested less compressed tables, fewer mobile member columns, an aligned mobile profile header, group-specific count borders and sidebar branding that does not overlap its collapse control.

## Changes

- Restored vertical breathing room across administrator tables: 8px desktop cell padding, 6px phone padding, 36px desktop row actions and 44px phone/coarse-pointer targets. Typical action rows are about 53–57px; content may grow naturally instead of being clipped.
- Attendance roster targets are 44px with 4px vertical padding and 8px row spacing.
- Phone Members table shows Member, Group and Actions. Contact, address and status remain available in member details; exports, filters and stored values are unchanged. Narrow-screen column widths reserve room for names and complete action targets.
- Mobile member details align the name centrally beside the avatar and place group/status together on the next row. Desktop retains avatar/name/group with status at the right.
- Each group-count border and number uses its group's dark ink token. Counts can widen to fit multiple digits instead of overflowing the border.
- Sidebar church name uses 16px/700 with a flexible brand area and dedicated collapse-button space. Branding is fully visible and collapse/expand still works.

## Guidance

[Material data tables](https://m2.material.io/develop/web/components/data-tables) uses a 52dp baseline as a reference for comfortable density. This project uses natural CSS row heights rather than enforcing a universal fixed height. Phone action targets follow the 44px size described by [WCAG's enhanced target-size guidance](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced); no claim of whole-app AAA conformance is made.

## Verification

- Browser checks cover desktop/phone row geometry, 320/390px hidden member columns and overflow, profile name/avatar and group/status alignment, all five group-border colors, multi-digit count fit, and sidebar name/collapse-button separation.
- Eleven focused profile/group/sidebar unit tests passed. Application/browser typechecking and production build passed.
- Phone member table/profile and desktop groups/sidebar screenshots inspected. A 320px name-width issue found during testing was corrected without reducing action targets.
- Final combined browser result recorded below.

## Release

Local frontend changes only. No migration, account changes or data writes. Hosted frontend deployment remains pending.
- Final combined browser run: all 13 scenarios passed. No fixed-height clipping, hidden-data deletion or permission changes were introduced.
