# Visual design

Status: **Existing interface documented; approved direction recorded. No redesign performed.**

## Principles

Keep the website warm, welcoming, and church-community-oriented. Use readable text, calm spacing, restrained borders, and honest empty states. Preserve the supplied church identity and photograph. Never present invented church details, records, or financial figures as real.

## Color palette

Task 004B supplies the approved direction below. Some current CSS values differ; this documentation does not change them.

| Color | Approved direction | Current `src/styles.css` |
| --- | --- | --- |
| Warm ivory | `#F7F5EF` | `#F6F2EA` |
| Soft sand | `#E7E1D4` | `#E7E1D4` |
| Forest green | `#405B49` | `#3B5842` |
| Muted gold | `#B58B58` | `#B58B58` |
| Dark text | `#292D29` | `#292D29` |
| Muted text | `#77766F` | `#64645C` |

Current CSS also uses darker gold ink (`#806035`) for readable accents and focus. The implemented design-system reference below records the current tokens. **Pending Approval:** whether a future visual task should align differing tokens with the supplied palette. Check text contrast before changing colors; approval of a palette is not proof that every text/background pairing is accessible.

## Typography

- PT Serif, bold: public headings and church branding.
- DM Sans: body text, forms, navigation, and practical dashboard headings.
- Fonts are served locally from `public/fonts/` with fallback fonts.
- Public heading sizes scale with screen width; workspace headings remain compact.

## Buttons and forms

Existing primary buttons use green with white text. Secondary buttons use a gold-ink border; quiet actions use restrained outlines. Corners are gently rounded, with approximately 46px-high main controls. Inputs have visible borders and focus outlines.

Preserve labels, keyboard access, required/optional indications, and clear disabled states. Working validation and server-error handling are planned with the backend; the current login and check-in interactions are prototypes.

## Public website layout

The homepage has branded navigation, a church photograph, a welcome invitation, About, Ministries, Activities, visit details, and a contact footer. Main actions lead to visit information and visitor check-in. The current image is `/images/church-hero.png`; logo and photograph have fallback behavior. The README uses this same PNG asset path.

## Admin dashboard layout

Desktop uses a left sidebar, top bar, summary strip, attendance/activity panels, and workspace links. Missing values are shown as unavailable. Financial totals are absent. Planned navigation labels do not imply completed modules or approved scope. The dashboard currently remains an unauthenticated preview.

## Responsive guidelines

- At 1200px and below, dashboard panels stack.
- At 1000px and below, public navigation becomes a menu and dashboard metrics use two columns.
- At 760px and below, public sections stack and the admin sidebar becomes a menu below a mobile header.
- Keep readable spacing, visible keyboard focus, image alternatives, and reduced-motion support.
- Preserve Escape-to-close and focus return in menu disclosures. Check narrow-screen overflow when adding working forms or tables.

## Frontend polish

Heading sizes now use shared CSS tokens across public sections, forms, and workspace pages; see the heading scale below. Public typography remains PT Serif; workspace typography remains DM Sans. Supporting text widths, form notices, disabled hover states, and narrow-screen controls are aligned. Check-in uses shared fields/buttons and a labelled choice group; completion moves keyboard focus to its heading. Existing color tokens are unchanged. Manual browser review remains with the project owner.

## Implemented design-system reference

Consolidated from the former root DESIGN.md. The palette comparison above remains the record of differences requiring approval.

---
name: IRM Ministries Cupang
description: A warm, peaceful and readable church welcome and workspace.
colors:
  green: "#3b5842"
  green-hover: "#304637"
  gold: "#b58b58"
  gold-ink: "#806035"
  ivory: "#f6f2ea"
  sand: "#e7e1d4"
  text: "#292d29"
  muted: "#64645c"
  line: "#d9d5cb"
  surface: "#fffefa"
typography:
  display:
    fontFamily: "PT Serif, Georgia, serif"
    fontSize: "clamp(2.25rem, 1.5rem + 2.5vw, 3.5rem)"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "PT Serif, Georgia, serif"
    fontSize: "clamp(1.75rem, 1.25rem + 1.5vw, 2.5rem)"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  workspace-title:
    fontFamily: "DM Sans, sans-serif"
    fontSize: "clamp(1.75rem, 1.5rem + .75vw, 2rem)"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  title:
    fontFamily: "DM Sans, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.2
  body:
    fontFamily: "DM Sans, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "DM Sans, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
    lineHeight: 1.6
rounded:
  control: "3px"
  panel: "4px"
spacing:
  space-1: "0.5rem"
  space-2: "1rem"
  space-3: "1.5rem"
  space-4: "2rem"
  space-5: "3rem"
  space-6: "5rem"
components:
  button-primary:
    backgroundColor: "{colors.green}"
    textColor: "white"
    rounded: "{rounded.control}"
    padding: "0.65rem 1.3rem"
    typography: "{typography.label}"
  button-primary-hover:
    backgroundColor: "{colors.green-hover}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "0.65rem 1.3rem"
    typography: "{typography.label}"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.green}"
    rounded: "{rounded.control}"
    padding: "0.65rem 1.3rem"
    typography: "{typography.label}"
  field:
    backgroundColor: "white"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "0.7rem 0.8rem"
    typography: "{typography.body}"
  workspace-panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.panel}"
    padding: "1.5rem"
  workspace-nav-active:
    backgroundColor: "{colors.green}"
    textColor: "white"
    rounded: "{rounded.control}"
    padding: "0.6rem 0.75rem"
---

# Design System: IRM Ministries Cupang

## Overview

**Creative North Star: "A Warm Welcome"**

Welcoming, peaceful and accessible, the system pairs warm paper tones with forest-green actions and readable typography. Refined serif public headings and clean sans-serif workspace text create a shared identity at different densities.

Controls are restrained, with minimal borders and no decorative shadows. Preserve the supplied church identity and keep unavailable information legible and honest. Avoid SaaS clutter and excess animation.

**Key Characteristics:**
- Warm tonal surfaces and forest-green actions.
- Readable serif headings and practical sans-serif controls.
- Calm spacing, restrained edges and visible keyboard focus.
- Original identity assets with graceful fallbacks.

## Colors

Warm ivory and sand support a muted forest and gold palette; frontmatter values are normative.

### Primary
- **Forest green:** primary actions, active workspace navigation, icons and the public About surface; the deeper green is the action hover state.

### Secondary
- **Muted gold:** the accent primitive. **Gold ink** supplies readable secondary-action borders, pending labels, public active links and focus outlines.

### Neutral
- **Ivory:** page ground. **Sand:** tonal section bands and quiet hover states.
- **Warm near-white:** workspace panels. **Charcoal:** main text. **Muted stone:** supporting text. **Soft line:** restrained dividers and panel edges.

**The Readable Accent Rule.** Use gold ink for small text and focus indicators; preserve forest green for primary action emphasis.

## Typography

PT Serif is self-hosted at weight 700, with Georgia and serif fallbacks. DM Sans is self-hosted at weights 400, 500, 600 and 700, with a sans-serif fallback. Font display uses swap; the serif bold and sans regular files are preloaded.

The display and headline roles serve public headings. Workspace titles use the sans title role, scaling from (1.75rem) to (2rem). Panel titles use the smaller sans title; body copy uses the base role, with compact supporting text commonly (0.8125rem–0.9375rem). Public section introductions reach (1.0625rem) and (65ch); empty-state copy stops at (45ch). The hierarchy uses explicit role sizes and responsive clamps, rather than a fixed mathematical ratio.

**The Two Voices Rule.** Keep the readable serif for public invitation and identity; use the clean sans for administration, controls and supporting text.

## Layout

The shared spacing rhythm runs from space-1 through space-6. Public content is centred in a (1280px) container with (48px) desktop side gutters and (20px) mobile gutters. Public navigation has its own (1490px) maximum. Public section spacing is generous; administration uses compact grouped controls and flat metric columns.

The workspace uses a (260px) sticky sidebar and content capped at (1400px), with (2.5rem) desktop padding. At (1200px), the dashboard panels stack. At (1000px), the sidebar narrows to (230px), metrics become two columns, and public navigation becomes a disclosure. At (760px), public content grids stack; the sidebar becomes a disclosed navigation region below a mobile header, content padding becomes (1.75rem 1.25rem), and panel padding becomes (1.25rem). The photograph has an additional (1800px) wide-screen rule. Surface composition and interaction priorities belong in `.impeccable/surfaces/`.

## Elevation & Depth

The implementation has no box shadows. Depth comes from ivory, sand and near-white tonal layering, forest-green bands and thin dividers. Panels remain flat at rest and on hover.

**The Flat Surface Rule.** Use tonal separation and restrained lines instead of decorative shadow stacks.

## Shapes

Controls have gently softened rectangular corners; panels are only slightly rounder. Fields and panels use thin solid borders. Avoid pill-shaped replacements for the established rectangular actions. Photography and broad public sections keep straight edges.

## Components

### Buttons

Quietly confident rectangular controls. Primary actions use forest green and white; secondary actions use a gold-ink border; quiet actions use a soft-line border and green text. Shared controls have a (46px) minimum height. Secondary and quiet hover states use sand. Background and color transitions last (160ms ease-out); disabled buttons have (0.55) opacity and a not-allowed cursor.

### Cards / Containers

Near-white workspace panels have a thin soft-line border and the panel radius and padding tokens. Metric summaries use open columns separated by thin rules rather than individual cards.

### Inputs / Fields

White fields have a (46px) minimum height, a (1px solid #a9aa9f) border and the shared control radius. Placeholders use muted text and the caret is green. The compact period select uses near-white, a soft-line border, a (40px) minimum height and (0.5rem 0.65rem) padding. No custom error-state vocabulary is established.

### Navigation

Public links use medium sans text; hover and current states use gold ink with a bottom rule. Workspace links have a (44px) minimum height, sand hover and forest-green active fill with white semibold text. Planned destinations remain labelled text. Both mobile disclosures expose expanded state, close on Escape and restore focus to the toggle.

### Empty States

Centre a thin-stroke green SVG icon (30px), a sans semibold title (1.0625rem), and muted copy (0.9375rem). Use a (0.8rem) gap and ample breathing room; explain what is unavailable without supplying invented records.

### Identity and Photography

Preserve the supplied logo source and its proportions; the persistent text brand remains when the logo fails. Use the original church photograph, fully contained on its sand band, with meaningful alternative text and a labelled fallback. Do not replace it with generated scenery or infer church facts from imagery.

### Focus and Motion

Interactive elements receive a gold-ink (3px solid) focus outline offset by (4px); the dark footer uses a lighter outline. Keep skip links keyboard-visible. Reduced-motion preference removes transition and animation duration. No entrance-animation system is established.

## Do's and Don'ts

### Do:
- **Do** preserve the supplied logo and original church photograph with their graceful fallbacks.
- **Do** use visible keyboard focus, labelled controls and readable supporting text.
- **Do** explain pending details and unavailable records honestly.
- **Do** separate content with space, tonal surfaces and restrained dividers.

### Don't:
- **Don't** add SaaS clutter, decorative shadow stacks or excess animation.
- **Don't** replace the established serif and sans pairing with display novelty.
- **Don't** fabricate church facts, records or financial figures.

<!-- Documentation records the implemented system; it does not assert that build, raster-provenance or visual-fidelity gates have passed. -->

## Heading consistency refinement

Shared CSS size tokens define the hierarchy: public hero 36?56px, public section headings 28?40px, form/workspace page titles 28?32px, subsection headings 20px, and panel/empty-state headings 18px (at the default 16px root size). PT Serif remains the public/form heading family; DM Sans remains the workspace family. Navigation and footer headings retain their compact contextual roles. Fluid sizes replace conflicting mobile overrides. Manual browser review is delegated to the project owner for this pass.
