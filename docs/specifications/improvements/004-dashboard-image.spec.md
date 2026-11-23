# Spec 004: Dashboard image performance

**Status:** Implemented and verified locally. Uncommitted. No hosted changes.

**Beginner explanation:** Image compression stores the same photograph using fewer bytes. A smaller download helps the dashboard appear sooner on slower connections. We already have an optimized WebP copy, so the change is to use it instead of the original large PNG.

## Outcomes and implementation checklist

- [x] 004.1 Add browser checks at 390 px and 1440 px. Measure the actual background response bytes and observe the optimized-image check fail against the original PNG.
- [x] 004.2 Change only the dashboard background URL in `src/styles/admin.css` to the existing `church-hero-1448.webp`. Keep the original photograph for the public fallback and existing image-generation script. No new assets or dependencies.
- [x] 004.3 Verify the WebP loads and decodes, stays below 300,000 response bytes, and no original PNG is requested by the dashboard. Preserve the existing gradient, crop, positioning, text, controls, spacing, and responsive layout. Verify useful content/actions remain if the image request fails.
- [x] 004.4 Run browser regressions, full tests, typechecks, build, visual inspection, and an independent review. Record measurements and update the spec index. Leave changes uncommitted.

## Scope and decisions

The 1448 px WebP has the same dimensions and photograph as the original. Reusing it at both viewport sizes preserves image detail without another breakpoint, encoder, component, or format dependency. This is an asset-reference optimization, not a redesign. No authentication, database, or hosting change is part of this spec. Existing Specs 001–003 and their pending hosted migrations remain intact.

The source PNG is 2,395,041 bytes and the existing WebP is 222,216 bytes. Browser tests must confirm the bytes actually requested, rather than relying solely on file sizes. The background should fall back to its existing gradient if the photograph is unavailable.

## Verification record

Follow `docs/AGENTS.md`, `docs/feature-workflow.md`, and `docs/testing/e2e.md`. Use the established fictional HTTP browser fixture. Check actual rendered mobile/desktop screenshots and compare layout measurements with the original source before claiming visual preservation. Local response-size reduction is not a hosted load-time guarantee.

## Review focus

Confirm the image exists, public fallbacks are retained, compressed media is actually used by the dashboard, existing design tokens/gradient/crop are unchanged, image failure does not hide the actions, and new tests exercise rendered behavior rather than source-string matching.

## Results — November 22, 2026

| Measurement | Before | After |
| --- | --- | --- |
| Actual background response at both viewport sizes | 2,395,041 bytes | 222,216 bytes |
| Image dimensions | 1448 × 1086 | 1448 × 1086 |
| Image response reduction | — | 90.72% |

Both new optimized-image checks failed against the original rendered PNG URL, after recording its actual response body and layout. After the one-line CSS change, all four focused scenarios passed: image load/decode and missing-image usability at 390 px and 1440 px. The browser confirms no original PNG request from the dashboard. The public homepage fallback and source PNG used by the existing optimization script are retained.

Normalized before/after browser measurements were equal at both sizes for the gradient, background position/size, padding, corner radius, text color, and panel coordinates/dimensions. Four before/after screenshots were visually inspected with no noticeable appearance change. These comparisons were performed during this delivery; the ongoing automated checks enforce the asset/decode/size/actions requirements and record screenshots/layout rather than asserting fixed pixel geometry against a committed baseline.

Local artifacts: `test-results/dashboard-image-{390,1440}.{json,png}` contain the latest response measurements and captures. This session's before/after captures were retained under ignored `.staging/spec-004/`. They contain only fictional browser-fixture content.

Final checks:

- `npm.cmd test -- --maxWorkers=2`: **420 tests across 62 files passed**, 150.09 seconds.
- `npm.cmd run test:e2e`: **55 browser scenarios passed**, including the four new image scenarios and existing public hero checks.
- `npm.cmd run typecheck`, `npm.cmd run typecheck:runtime`, `npm.cmd run build`, and `git diff --check`: passed.
- Production output inspection confirmed the compiled welcome rule uses the WebP and the built image is 222,216 bytes.
- Independent read-only review found no actionable correctness, performance, or accessibility issue within this slice. No security review was needed for this isolated static asset-reference change.

The measured reduction is in image response bytes, not a promise of a particular hosted load-time improvement. No new image, package, backend operation, commit, push, or deployment was created. Earlier Specs 002–003 still require their separate hosted database migrations before the combined frontend is deployed.

Design-tool context reported stale generated metadata and an old dashboard surface reference. These optional local tooling artifacts were left untouched; refreshing them is separate from this spec.
