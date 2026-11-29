# 024: Mobile workspace and account help

November 29, 2026. Frontend-only refinement using Impeccable. No hosted deployment, schema or account changes.

## Design decisions

- Use a shared compact top bar with navigation, the actual page heading and essential actions. Dashboard keeps its existing visually hidden heading. Desktop page headings remain in content.
- Phone Add and Export controls use familiar plus/download icons, 44px targets, accessible names and title text. Desktop buttons and export menu options retain visible labels. Icon-only controls save width but are less explicit for first-time users; these are deliberately limited to contextual top-bar actions.
- Sidebar logo, church name and close button share a single flex row. Escape, focus return and navigation behavior are preserved.
- Phone dashboard metrics use two columns of square cards and smaller, readable typography. Comparison dates remain available in a labelled disclosure below the grid; they are not clipped or removed. Desktop dates remain inside cards.
- Account help separates username status/setup and password recovery into task rows. The recovery action has a brand-colored outline and tinted background. A disclosure contains the four-step invitation/setup/activation/sign-in guide and recovery constraints, reducing initial text density.
- An existing username is shown rather than offering an unavailable second choice. Saving a new username refreshes the sidebar/account caches.

## Implementation

`PageHeader` uses a shared React portal target supplied by the compact shell. This moves the real heading and controls instead of duplicating titles or positioning unrelated elements with fixed coordinates. Existing export docking remains in use. No new dependencies.

## Research references

- [Material app bars](https://m3.material.io/components/app-bars/): current-page navigation with a small set of essential actions.
- [NN/g icon usability](https://www.nngroup.com/articles/icon-usability/): icon ambiguity and the value of labels. Retain full labels outside the constrained phone toolbar and use accessible names for compact controls.
- [GOV.UK buttons](https://design-system.service.gov.uk/components/button/): clear action hierarchy and avoiding competing primary actions.
- [GOV.UK task lists](https://design-system.service.gov.uk/components/task-list/): considered and deliberately not adopted as an interactive completion tracker, because administrator invitation steps follow a required order. A simple ordered guide is more appropriate here.

## Verification

- Focused layout/account/export unit suite: 19 passed before the added username-state regressions.
- Responsive checks passed at 320/390/768px for all seven page headings, action alignment, navigation branding, Escape/focus return and account help. Square metric geometry and text fit passed at 320/390px.
- Inspected phone member header, account help, sidebar and dashboard screenshots. Preserved 44px phone action targets.
- Production build passed. Final combined tests/typecheck results recorded below.

## Release

Frontend commit/CI/deployment still required. No migration or function deployment is needed for this refinement. Account help reads the username-only profile RPC already applied to staging by improvement 022.

Final verification: all 467 unit/integration tests across 66 files and all 116 browser scenarios passed. Application/browser typechecking and final production build passed. Final desktop account-help screenshot also inspected; recovery emphasis is visible. No hosted deployment performed.
