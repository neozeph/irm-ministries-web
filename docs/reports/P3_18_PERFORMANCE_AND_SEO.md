# P3-18 — Measured loading and SEO improvements

November 19, 2026 (Asia/Manila). User reprioritized practical performance and SEO work. The Giving conflict/acceptance work previously proposed as P3-18 remains backlog, not completed by this change.

## Delivered locally

| Change | Purpose and evidence |
| --- | --- |
| Responsive WebP hero | The original 2,395,041-byte PNG is retained as fallback. Added 640/960/1448-wide WebP variants of 54,276/116,786/222,216 bytes. `HeroSection.tsx` selects a suitable source while accounting for the full-height portrait crop. The measured mobile browser selected 1448px, preserving detail at high device density. |
| Nonblocking image decode | Hero and lower-page worship images use asynchronous decoding. Worship keeps lazy loading and now has dimensions/alternative text matching the actual supplied photograph. |
| Local Anton font | Added the same font's Latin WOFF2 subset, 18,612 bytes, with its SIL OFL license and official source reference. Removed the render-blocking Google Fonts stylesheet and its preconnections. The font loads on demand when used. |
| Removed unused preload | The 183,172-byte PT Serif preload was unused by rendered application typography. Removed only the preload; original font/source/license files remain. The existing DM Sans preload is retained. |
| Public metadata | Static title and description identify the church and existing locality. Added Open Graph/social text, theme color and the existing logo as favicon. No new church facts or domain were invented. |
| Route metadata | `RouteMetadata.tsx` updates page titles/descriptions and requests `noindex, nofollow` on non-public routes. Returning to the homepage restores public indexing metadata. Descriptions never contain administrator or member data. |
| Repeatable local tools | `scripts/optimize-public-images.mjs` derives assets from the retained PNG using the pinned Playwright browser. `scripts/measure-homepage.mjs` samples a production build while blocking every external request. Neither connects to Supabase or authenticates anyone. |

No dependency upgrade, database change, account operation, schema change, deployment, commit or push occurred. Public branding, photograph content, navigation and administrator authorization were preserved.

## Before/after measurement

Three cold-cache Chromium contexts per build, 390×844 viewport, device scale factor 2, 200,000 bytes/second download throughput and 100 ms emulated latency. Same machine and benchmark script. External HTTP was aborted in both versions, so this does not include actual Google Fonts latency or real hosting/CDN behavior. The benchmark uses the production build, not the Vite development server. Reported values are medians.

| Metric | Before | After |
| --- | ---: | ---: |
| Loaded resource body bytes, excluding navigation HTML | 2,972,636 | 635,823 |
| Resource body reduction | — | 78.6% |
| Full document load event | 15,256 ms | 1,023 ms |
| Observed largest-contentful-paint entry | 1,464 ms | 1,092 ms |
| Observed initial layout shift score | 0 | 0 |
| External request attempts per sample | 1 | 0 |
| Selected hero image body | 2,395,041 bytes | 222,216 bytes |

The image body is 90.7% smaller for the selected source. Total-page load time and LCP are different metrics: **do not call the full-load reduction an LCP improvement of the same size**. These bounded lab samples are not a Lighthouse score, field Core Web Vitals certification, INP measurement or a guarantee of real-user speed. Background machine load, viewport and network can change timings.

Raw sanitized samples are retained locally in ignored `.staging/performance-before.json` and `.staging/performance-after.json`. The before build was the previously verified candidate; the after build includes this working-tree change.

To reproduce after building:

```powershell
npm.cmd run build
node scripts/measure-homepage.mjs .staging/performance-sample.json
```

Port 4180 must be free. The script owns and closes its local preview server/browser. The current retained PNG can regenerate the WebP files with `node scripts/optimize-public-images.mjs`; this does not fetch new imagery.

## Verification

- Updated route unit assertions first failed on the absent title/robots behavior. The browser case first failed on the missing requested metadata/source behavior.
- Full final unit/component/database suite: **417 passed across 70 files**.
- Full final isolated browser suite: **37 passed**, including responsive image selection and public/private metadata transitions.
- Application/E2E typecheck and production build passed. Existing runtime source/dependencies are unchanged; the same-day trusted runtime typecheck and zero-vulnerability audit remain prior evidence, not newly rerun checks for this frontend slice.
- Script syntax checks and diff whitespace checks passed. Mobile renders at 320/390 pixels and the desktop responsive case were checked; supplied photograph content and layout are retained.
- One full-browser pass caught an assertion reading `currentSrc` before browser source selection completed. The assertion now waits for that actual state rather than adding a fixed sleep or retries. The entire browser suite then passed.

## SEO limits and remaining work

The user confirmed there is no final domain yet. Canonical URLs, `og:url`, an absolute social preview image URL, domain-specific sitemap and Search Console submission are deliberately deferred. There are no placeholder canonical URLs or invented production addresses.

Client-side `noindex` is an indexing hint after JavaScript runs, not an access-control mechanism. At deployment, configure and inspect private-route `X-Robots-Tag: noindex` responses and staging indexing policy. Do not block those URLs in robots.txt and assume that guarantees removal from search; [Google documents the distinction between crawling and indexing](https://developers.google.com/search/docs/crawling-indexing/robots/intro). Authentication/RLS remain the protection for private data.

The public page still renders its body in the browser. Static pre-rendering, verified local-business structured data and host/CDN cache/compression configuration are further SEO/performance work, not implemented here. No search-ranking improvement or final live SEO acceptance is claimed.

## What to do next

1. Review this new source/assets delta and refresh the exact-version PR/CI handoff. P3-17's 26-file manifest remains a historical snapshot of commit `0ba93ea`; it no longer describes the full proposed working tree.
2. Benchmark representative authenticated pages/data at an explicitly chosen scale before changing request caching, SQL or permissions for speed. This report measures public loading only.
3. Complete safe Giving conflict categorization and align the acceptance fixture with the date-based UI. The implemented app's other missing/optional features remain in P3-16.
4. When a public host/domain is chosen, finish indexing headers, canonical/sitemap/social-image settings, compression/cache verification and a real-device/live performance check.
5. Keep broader recovery/operational acceptance separate. No new CMS, roles or payment module was introduced implicitly.
