# Member profile modal

The standalone member details page has been removed. View from Members or dashboard opens the shared profile modal while retaining the current page. Existing direct profile URLs open it over Members. Profile initials/group colors, dark border, contact/address/date information and revision-aware edit/archive behavior remain. Editing uses the existing form dialog; focus returns correctly and dialogs do not stack. Shared modal backdrops now blur by 6px.

Files: MemberDetailsModal replaces MemberDetailsPage and the obsolete route boundary; MemberProfileLink handles dashboard links; MembersPage and App route the viewer; shared Modal focus cleanup respects newly opened dialogs; MemberActions avoids scrolling during menu focus. Updated profile/directory tests and added modal interaction/direct-link/retry coverage.

Local Edge checks at 1440px and 390px used fictional records with production requests blocked: centered, contained modal; computed 6px backdrop blur; current directory URL retained; one dialog during edit/cancel; Escape dismissal; opener focus restoration; direct URL closure returns to Members. Desktop/mobile screenshots were inspected. No page errors. Temporary browser fixtures were removed.

No hosted resource, database, authentication, dependency or deployment changes.

Validation: 260 tests across 58 files pass (`vitest --configLoader runner --maxWorkers=2`); type checking, production build and diff whitespace checks pass. Lint is unavailable because the repository has no lint configuration. Browser verification used local fictional fixtures, not a signed-in hosted session.
