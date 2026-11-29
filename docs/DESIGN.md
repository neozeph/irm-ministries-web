# IRM Cupang design system

## Current typography — November 29, 2026

Google Sans Flex is the sole website type family, replacing Anton, DM Sans and serif treatments described in historical entries below. Main titles use Black 900, sections/panels Extra Bold 800, controls/emphasis 600–700 and body/supporting text Medium 500 minimum. Black means weight, not a color change. Local variable WOFF2 files use optical sizing and swap; PDF exports use the matching static Medium TTF. See [improvement 025](specifications/improvements/025-google-sans-typography.spec.md). Source changes are verified locally; frontend and email-template publication remain pending.

Current scope — November 14, 2026: remove the public check-in page and its desktop/mobile/visit actions. Preserve the homepage identity, public section links and worship schedule. Administrator attendance and visitor-registration analytics remain. Earlier preview descriptions are historical. See [P1-03](reports/P1_03_CHECKIN_REMOVAL_USER_MANAGEMENT.md).

## Revision II ? pending production deployment

Dashboard, monthly Reports, service roster, CSV/PDF exports, Giving Method, cached access verification and Settings/backup workflows are implemented and verified locally. Migrations 005?007 are **not applied to production**: automatic review requires explicit approval for privileged restore/erase deployment. New frontend contracts require that schema. No hosted records/Auth settings changed. [Project manager delivery report](sprints/revision-ii.md) and [deployment handoff](setup/REVISION_II_DEPLOYMENT.md) supersede older conflicting current-state notes below.

## Current admin workspace ? November 11, 2026

The fixed admin header is removed. Pages own concise Anton headings in content; a compact menu button opens the existing mobile drawer. Sidebar branding uses a 32px logo, existing collapse controls and bottom public-site/sign-out/profile actions. Supporting typography and existing palette/radii are preserved.

Central group tokens in admin.css: Kababaihan light/dark red, Kalalakihan blue, YMO yellow, YWAP green, Kidz violet. GroupTag, avatars and group indicators share the mapping. Table addresses truncate; horizontal profiles show complete addresses and a top-right status tag. Giving reuses the modal, themed native date inputs, summary cards, icon actions and shared pagination. This supersedes older header/palette notes below. [Delivery and visual checks](sprints/giving-records.md).

## Complete UI system refinement — November 11, 2026

Current workspace styling is in `src/styles/admin.css`, consuming the palette in Tailwind. Control radius is 8px; panel/dialog radius is 12px; workspace controls are at least 44px tall. Anton defines workspace section/panel/dialog headings (24px main, 20px panels); DM Sans remains the body/control face. Public church imagery/editorial composition remains intact. Use flat bordered surfaces, quiet row hover, 24px desktop panel padding, 20px compact padding, and responsive two-panel layouts. Floating menus alone use the soft elevation token; buttons have no gradients/raised effects in the workspace.

Shared Panel/StatCard/TableToolbar/DataTable pagination establish page patterns. Status tones: success for active/present/posted/open; warning for visitor/excused/draft/pending; neutral for inactive/archived/closed. Status text remains visible, so meaning does not depend on color. Group-avatar mapping remains unchanged. Native dialog semantics, named icon controls and table scroll regions are retained. See [visual verification and scope](sprints/ui-system.md). This section supersedes earlier conflicting radii and workspace button treatments below.

## Workspace refinement — November 11, 2026

Admin header is fixed, uses the existing Anton Google Font for its 24px section title, and retains a subtle bottom border. Supporting text/controls remain DM Sans. Header height is measured to reserve scrolling content space. Feature titles are not repeated inside the admin shell. Members uses deterministic initials-avatar palette mapping: Kalalakihan primary/white, Kababaihan secondary/foreground, YMO accent/accent-foreground, YWAP primary-light/primary-dark, Kidz information-surface/foreground. No new palette or dependencies. Menus/dialogs/actions reuse existing control sizes and radii. See [refinement record](sprints/workspace-refinement.md).

Status: implemented in source; TypeScript/build verification is recorded below. Browser visual review remains pending with the owner. This document supersedes the earlier overlapping design notes.

## Identity and principles

Warm, grounded, welcoming, and organized. Preserve supplied church identity and photography. Let typography, photographic composition, and spacing carry the public experience. Use neutral, flat surfaces for administration. Never invent church facts or present preview records as real.

## Centralized theme

Tailwind CSS v3 is installed. The single editable palette is in `tailwind.config.js` under `theme.extend.colors`. Components use semantic utilities; custom CSS consumes the same values through Tailwind's build-time `theme()` function. Existing CSS variables such as `--green` are compatibility aliases resolved from that theme, not a second palette. No dark-mode toggle exists; inverse surfaces are deliberate composition choices.

| Semantic token | Value |
| --- | --- |
| `brand-primary` | `#023031` |
| `brand-primary-dark` | `#023031` |
| `brand-primary-medium` | `#315657` |
| `brand-primary-light` | `#A8BDA8` |
| `brand-primary-hover` | `#124748` |
| `brand-primary-active` | `#012223` |
| `brand-primary-foreground` | `#FFFFFF` |
| `brand-secondary` | `#E7E1D4` |
| `brand-accent` | `#B58B58` |
| `brand-accent-foreground` | `#023031` |
| `background` | `#F7F5EF` |
| `section-background` | `#E7E1D4` |
| `surface` | `#FFFEFA` |
| `surface-elevated` | `#FFFFFF` |
| `surface-inverse` | `#023031` |
| `foreground` | `#292D29` |
| `text-secondary` | `#566052` |
| `muted` | `#64645C` |
| `text-inverse` | `#F7F5EF` |
| `text-inverse-muted` | `#C5D3C4` |
| `link` | `#023031` |
| `border` | `#D9D5CB` |
| `border-subtle` | `#E7E1D4` |
| `border-strong` | `#85877B` |
| `focus-ring` | `#806035` |
| `focus-inverse` | `#EAD3B2` |
| `success` | `#28563A` |
| `success-surface` | `#E8EDE5` |
| `success-foreground` | `#FFFFFF` |
| `warning` | `#80551D` |
| `warning-surface` | `#F7EDDC` |
| `warning-foreground` | `#FFFFFF` |
| `destructive` | `#A12F2F` |
| `destructive-hover` | `#852626` |
| `destructive-surface` | `#F9E9E7` |
| `destructive-foreground` | `#FFFFFF` |
| `information` | `#023031` |
| `information-surface` | `#EAECE2` |
| `information-foreground` | `#FFFFFF` |

Muted text is deliberately darker than the proposed #77766F for readable body copy. Gold is an accent; dark accent foreground is used on gold, while the darker focus-ring token supplies readable small accents. Inverse surfaces use warm ivory and inverse-muted sage.

## Typography

| Role | Family | Size and weight |
| --- | --- | --- |
| Hero invitation | Georgia | fluid 32?64px, normal |
| Public section heading | Anton | fluid 32?56px, normal |
| Editorial body | Georgia | fluid 24?36px, normal |
| Mission, Vision, Core Values titles | Georgia | 24px, bold |
| Form page heading | Georgia | fluid 28?32px, bold |
| Workspace page heading | DM Sans | fluid 28?32px, semibold |
| Panel/empty-state heading | DM Sans | 18px, semibold |
| Body and form input | DM Sans | 16px, regular |
| Supporting/navigation/label/button | DM Sans | 14?15px; medium/semibold for controls |
| Metrics | DM Sans | tabular numerals, existing compact metric hierarchy |

Anton uses the existing Google Fonts stylesheet with display=swap and fallback fonts. DM Sans is served locally. Georgia is a system serif. The original PT Serif assets are retained but are no longer the primary editorial role. Do not use Anton for body text or operational interfaces.

## Components and interaction

Button and ButtonLink share variant classes. Primary uses a restrained green bevel; secondary uses an ivory/beige bevel. Quiet and ghost actions remain restrained. Destructive uses a solid error color. Disabled/loading states prevent activation, loading exposes aria-busy, and focus uses a visible 3px ring. Hover never clears a gradient background; only shadow/transform transition on shared beveled controls.

TextField associates its label, optional hint, and optional error with a unique input ID. Errors set aria-invalid and use an announced error message. Inputs, selects, textareas, checkboxes, and radios share theme colors, 4px control corners where appropriate, and visible focus. Native validation remains in the prototypes; these styles do not establish server validation.

Notice provides information, success, warning, and error tones. EmptyState provides honest unavailable content. No new modal, data table, or dropdown workflow is introduced solely for styling; future versions must reuse these tokens. Existing search and management actions remain disabled.

## Spacing, shape, and surfaces

Use the existing 8/16/24/32/48/80px spacing rhythm. Major landing sections use responsive Tailwind section padding (80px mobile, 112px desktop); workspace padding remains compact. Inputs and buttons have a 46?48px minimum height; navigation has at least 44px touch targets. Controls and panels use 4px theme radii. Preserve fluid grids at the existing breakpoints rather than fixed-width forms.

Panels use a single thin default border and no decorative shadow. Strong borders identify inputs; subtle borders divide content. Header elevation is slight. Button bevels use small inset highlights and offset soft shadows derived from theme colors. Hero shadow and photographic overlays consume theme colors as well.

## Public composition

Header overlays the hero without a visible top-state rule, then becomes translucent beige on scroll. The hero keeps the supplied sanctuary image, top/bottom forest gradients, natural center, and lower white Georgia welcome text. Our Foundation uses ivory; Worship Together pairs the photo with an evergreen schedule panel; the visit invitation uses beige; the footer has a deep forest gradient. Keep exact approved mission, values, schedule, location, verse, and Facebook link.

Light heading gradients are vertical, white through 80% and sage in the final 20%. On ivory/beige use the dark counterpart for contrast. The hero is plain white, not gradient text. Reduced motion suppresses animation. Section content is visible before JavaScript enhancement, and closed mobile navigation is inert.

## Operational composition

Dashboard, members, administrator attendance, giving, reports, settings and login consume the same brand palette and controls. Keep flat neutral panels, readable sans-serif data and green active navigation. Public check-in is excluded from the current release.

## Verification and limits

TypeScript and production build pass. Automated source scanning rejects raw hex/RGB/HSL colors in src and index.html; all authored color literals are centralized in the Tailwind theme. CSS transparent/currentColor/system forced-colors values and Tailwind's built-in black for shadows are intentional platform primitives. No ESLint configuration exists. Source and computed palette contrast are reviewed; browser screenshots and interactive responsive checks at 1440/1280/768/390/360px remain pending. External Anton delivery is not verified.

## Revision III ? November 12, 2026
Primary and inverse surfaces now use jade #023031 via Tailwind tokens. Member and profile initials use the control radius. Dashboard uses 44px metric icons, contrasting ivory/sand welcome actions, compact two-column recent members (one column on narrow phones), stretched paired panels, baseline bar animation with reduced-motion suppression, and PHP line charts with grids and a jade area fill. Rendered responsive and staging verification remain pending; see sprints/revision-iii.md.

## Revision IV — November 12, 2026

Dashboard vertical attendance and giving charts now use Recharts 3.10.1, with jade flat bars, integer attendance axes, PHP giving axes, horizontal grids, hover/keyboard tooltips and motion that respects reduced-motion preferences. Giving plot height is 380px desktop/tablet and 320px mobile; X ticks share the plotted points' scale and permanent values are removed. Existing compact horizontal report breakdowns remain. Four metric cards use stretched 76px-wide icon backgrounds and 56px icons (72/52px mobile). Recent Members always has two columns, with row-right status on desktop and Active badges hidden on mobile. Monthly Visitors counts member-form registrations marked visitor with added_on in the current Manila month, regardless of attendance. See [Revision IV delivery and browser evidence](sprints/revision-iv.md). No hosted changes were performed.

## Member profile modal — November 12, 2026

Member viewing is now a modal over the originating directory/dashboard, using the existing native dialog component and a 6px blurred backdrop. Remove the standalone profile page composition and back link. Preserve group-colored first/last initials with a darker matching border, full member information and edit/archive actions. Editing uses the existing form modal, with one active dialog and focus restoration. Direct profile URLs open the same viewer over Members. Local Edge checks at 1440/390px verified layout, blur, same-page opening, edit/cancel, Escape, focus restoration and direct-link closure with fictional records; no browser errors were observed.

## Group cards and row viewing — November 12, 2026

Group cards replace the color dot with a group-colored rounded count badge at top left. The title and active-member total sit to its right; up to four member initials previews appear below. At phone widths, cards stay in two columns with a square aspect ratio, count above title/active total, at most two avatar previews and an accurate remaining-member count. The whole phone card links to the filtered directory. Empty groups retain their zero count and no-members message. Local Edge checks at 1440/768/390/360px confirmed no horizontal overflow, four/two avatar limits, and 173px/158px square cards at 390/360px. Screenshots were visually inspected.

Connected member rows open the shared profile modal on double click, Enter or Space, excluding embedded interactive controls. Dismissal restores focus to the row. Existing action-menu viewing remains. Local Edge double-click/focus-restoration checks and regression tests pass; no data queries or hosted resources changed.

## Mobile controls and service attendance — November 12, 2026

Member directory: mobile hides Reload members; group/status/reset controls share a single line below search. Reset uses a named icon. Select arrows have inset padding throughout the admin UI, with native forced-color fallback. Member contact cells never wrap and mobile table text is 12px.

Attendance list: remove notice and refresh action; add month and four-digit year filters with reset. A month chosen without a year selects the current Manila year. Live filtered reads remain server-paginated through existing services/member/attendance tables, with exact totals and attendance counts limited to selected service IDs; default unfiltered reads retain the existing RPC. No schema/hosted changes. Date and AM/PM time share a cell, Open uses a jade action and a compact icon on mobile, and row double-click/Enter/Space opens the service.

Service roster: heading Sunday Service with date/AM-PM time below; no refresh or Philippine-time label. Back icon and Export share the navigation line. The present/member total is highlighted in jade; member group badges are removed from rows. Saving uses an indeterminate green fill behind the row with reduced-motion fallback and hidden screen-reader status. Confirmed checkbox values, duplicate-write protection, error handling and filtered exports remain unchanged.

Local Edge fixture checks passed at 1440/390/360px: aligned member filters/reset, hidden mobile reload, 38px select-arrow padding, nowrap contact cells, service filters and row navigation, contained Open action, aligned Back/Export, 6pm/8am formatting, 64px roster rows, actual saving animation and successful confirmed save. Screenshots were visually reviewed; no browser page errors. Test fixtures used fictional records and blocked production requests.

## Giving and navigation refinement — November 12, 2026

Removed the manual Reload Members, Refresh Groups and Refresh Giving buttons at all viewport sizes. Error/retry controls remain. Sidebar branding groups the logo and IRM Cupang title together, including the mobile drawer.

Giving summary cards have light type-based surfaces matching the existing tag palette (tithes blue, offerings green, love gifts red; total uses the neutral jade surface). Phone metrics stay in two columns as rounded squares and use K/M currency abbreviations; desktop retains full currency values. Date filters and the named clear icon share one row on phones/tablets, with search on its own line. The giving form is arranged as date, giver search/selection, type/method and amount; service search/selection is removed. New records are date-only. Existing service links are preserved if the date is unchanged, and cleared when the user changes the giving date, because linked receipts otherwise inherit the service date. Saved giver selection is controlled so asynchronous options cannot reset its display to Anonymous.

Local Edge verification with the real admin layout and fictional repositories passed at 1440/768/390/360px: four distinct light metric surfaces, 173px/158px square phone cards, compact amounts, aligned date filters/clear action, adjacent drawer logo/title, writable giving dates, no service options and the correct saved giver. Screenshots were visually inspected. Production requests were blocked; no hosted records, schema or authentication settings changed.

## Reporting and mobile export dock — November 12, 2026

Access checking now includes a visible Lucide spinner and the existing status text; reduced motion keeps a static indicator. Giving's Total Giving card uses the existing medium jade token with ivory text.

On phones (up to 640px), admin exports move to the shared header row beside the hamburger. Pages with one export retain its direct control; Reports collects its four export actions under a single top-right Export menu to prevent overflow. Desktop/tablet exports keep their original positions. Settings Download Backup uses the same mobile dock. The dock preserves each export's filters, callbacks, busy/error handling and menu semantics.

Reports uses light colored compact-value metrics, with two square columns on phones. Type/method breakdowns use Recharts pie charts with legends only for positive totals and exact PHP hover/focus values. The weekly giving line chart comes before attendance in the second paired row; paired panels stretch equally. Faithful Attendees is a separate bottom table with internal scrolling. Its UI data is no longer limited to ten people. Monthly PDF export omits the attendee table entirely while retaining summary/chart data.

Weekly giving uses Monday-Sunday calendar weeks clipped to the selected Manila month, zero filled; values aggregate in minor units before returning chart values. Existing reporting RPCs remain unchanged; frontend enrichment reads existing administrator-only giving and attendance/member/service relationships in pages of 500. Attendance ranking deduplicates services and excludes future service dates consistently with the existing report. No schema or hosted changes were needed.

Settings panels use equal grid rows at desktop and mobile widths. Local Edge checks with the real admin layout and fictional repositories passed at 1440/768/390/360px: 397px equal desktop pie panels, equal 459px trend panels, 173px/158px phone metric squares, active legend filtering and PHP tooltips, a scrolling 35-person table, equal Settings panel heights, and mobile export alignment on all supported export pages. Screenshots were visually inspected; no page errors or horizontal page overflow. No connected hosted session was exercised. Tests: 280 across 61 files pass; typecheck and production build pass.
# Mobile workspace refinement — November 29, 2026

Compact workspaces share one top row for the navigation button, page heading and relevant actions. Dashboard retains no visible page title. Phone Add/Export controls use 44px icon targets with accessible names; desktop controls and export menu options keep their text. Sidebar branding and the close button remain on one line.

Phone dashboard metrics form a two-column square grid. Smaller text and a separate comparison-period disclosure preserve readability without clipping data. Account help uses separated username/recovery task rows with an emphasized recovery action and an expandable access guide. Existing usernames are shown instead of offering repeat setup. See [improvement 024](specifications/improvements/024-mobile-workspace-account-help.spec.md) for research and verification. Source implementation is local; frontend deployment remains pending.
