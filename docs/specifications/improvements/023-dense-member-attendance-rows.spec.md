# 023: Denser member and attendance rows

November 29, 2026. Local CSS refinement only; no migrations, hosted changes or data writes.

## Changes

- Member and service tables use 2px vertical cell padding on desktop and no extra vertical cell padding on phones/coarse pointers. Text remains at its established size.
- Member action buttons and desktop service links are 32px tall. Phone/coarse-pointer targets remain 44px.
- Attendance checkbox targets are 32px on desktop and 44px on phones/coarse pointers. Avatars are 28px, roster vertical padding is reduced, and row gaps are 6px.
- Desktop service date/time appear on one line to avoid a second line setting the minimum row height. Phone dates and times remain stacked.
- Long names and inline errors may grow naturally. No clipping or fixed row heights. Filtering, pagination, confirmations, keyboard navigation and saved data are unchanged.

## Verification

- Phone/desktop geometry checks enforce ordinary member/service rows ≤46px/38px and roster rows ≤46px/36px, plus checkbox/action target minimums and no page overflow.
- Rendered phone member table and desktop roster screenshots inspected. Final workflow/build results recorded below.

## Product requirements review

Reviewed current source, `docs/REQUIREMENTS.md`, `docs/PROJECT.md`, service-attendance specification and launch evidence. Core modules are connected. Added a current requirements note to supersede misleading historical placeholder statuses; linked the remaining launch gates to the dated status board. Public schedules already exist in source, so owner confirmation is required rather than claiming the schedule feature is absent. Frontend deployment, final real-account/email/business acceptance, backup/restore evidence and production release verification remain open in the recorded evidence.
- Final verification: all 15 compact-layout, attendance-performance and core member/service/giving workflow browser checks passed. Production build passed. No full unit rerun was needed for this CSS-only change.
