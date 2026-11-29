# 025: Unified Google Sans typography

November 29, 2026. Owner requested Google Sans throughout, varying weights with Medium as the minimum and Black for main titles. Uses Impeccable for the existing public/admin surfaces.

## Font and hierarchy

Google Sans's standard source supports 400–700; Google Sans Flex supports real heavier weights. Flex is therefore used rather than synthesizing extra bold/black. Reference: [Google Sans source](https://github.com/googlefonts/googlesans/blob/main/README.md), [Google Sans Flex metadata](https://raw.githubusercontent.com/google/fonts/main/ofl/googlesansflex/METADATA.pb), [Google Design's family overview](https://design.google/library/google-sans-flex-font).

| Role | Weight |
| --- | --- |
| Main page/hero titles | Black 900 |
| Section/panel/modal headings | Extra Bold 800 |
| Subheadings, labels and controls | 600–700, with quiet labels at 500 |
| Body, tables and supporting text | Medium 500 minimum |

Hierarchy also depends on size, line height, contrast and spacing. Heavy titles identify the first reading point; supporting text retains lower emphasis without using thin weights. Optical sizing adapts glyph design to rendered size. [Google's web-font guidance](https://design.google/library/choosing-web-fonts-beginners-guide) explains why small-text legibility matters alongside display appearance.

## Changes

- One family across public sections, branding text, authentication, administrator shell, controls, tables, charts and modals. Semantic font tokens all resolve to Google Sans Flex. Existing colors remain unchanged; Black refers to weight, not forcing text to black.
- Local Latin/Latin-ext WOFF2 subsets at 500–900, `font-display: swap`, optical sizing and a single Latin preload. No runtime Google Fonts request on the website. SIL OFL included.
- Replaced all six old font binaries and obsolete licenses/source files for Anton, DM Sans and PT Serif. New binary assets total 333,052 bytes versus 394,852 bytes previously; this is asset footprint, not a measured page-load improvement.
- Updated PDF generation/tests to a matching static Medium TTF compatible with jsPDF. A real multipage PDF test passes.
- Updated local invitation/reset/magic-link templates and their sandboxed fictional-link preview to request the same family with a sans-serif fallback. Email clients control remote-font support. Hosted template installation is separate and was not performed.
- Adjusted compact header type to fit the wider family. Phone table targets, square metric geometry and one-line sidebar layout are preserved.

## Verification

- 14 typography/home/mobile/density browser scenarios passed at 320/390/768/1440px. Tests confirm the actual local font loads, headings compute to 900, body computes to 500, no horizontal overflow and no old-font requests.
- Inspected phone homepage and administrator screenshots with the loaded new font.
- 30 focused form/PDF unit tests passed. Application/browser typechecking and production build passed.
- Final export/core browser results recorded below.

## Release

Source/assets only. No database migration, account changes or hosted deployment. Website and email-template publication remain pending.
- Final core/export browser suite: all 14 scenarios passed. Combined with typography/layout checks, 28 browser scenarios passed for this refinement. No full-suite rerun is claimed for this font-only task.
