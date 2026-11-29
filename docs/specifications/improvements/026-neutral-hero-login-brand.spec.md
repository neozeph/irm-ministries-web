# 026: Neutral hero and live login branding

November 29, 2026. Owner requested removal of the hero gradient, a darker uniform background overlay, shadowed text, inset edge-aligned homepage header components and a Learn more/down-arrow action.

## Changes

- Replaced the green gradient with a uniform warm charcoal overlay at 60% opacity. The image keeps its warm wood/gold colors. White text retains a restrained shadow; readability comes from the darkened background rather than shadow alone.
- Learn more is a native link to `#foundation` with a decorative down-arrow icon, a 48px target, visible focus, darkened hover treatment and native keyboard behavior. The target section is programmatically focusable; existing scroll offset/reduced-motion behavior remains.
- Public header branding and navigation use full available width with fluid 24–64px side padding rather than a centered 1280px cap. Interior reading measures are preserved.
- Shared authentication branding now explicitly uses the sans type token.

## Local font diagnosis

The existing localhost:5173 Vite process still compiled the old Tailwind configuration: the served stylesheet contained `--font-display: Georgia, Times New Roman, serif` and DM Sans despite the updated source. Verified the bound process was this repository's Vite CLI, then restarted only that process with the same default mode and strict port 5173. The local server remains available for the user's work.

A fresh browser on the actual localhost:5173 login page confirms the brand text computes to Google Sans Flex, weight 700. No credentials were entered or accounts changed.

## Verification

- Seven home/typography browser checks passed at 320/390/1440px, including login branding, uniform overlay without a background image, inset header edges, Learn more hash/focus behavior and no overflow.
- Phone hero screenshot inspected. Application/browser typechecks and production build passed.
- Final hover treatment darkens the CTA background rather than lightening it, preserving white-text contrast.
- No hosted deployment, migration, email changes or data writes.
