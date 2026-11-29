# 029: Staging UI deployment check

November 29, 2026. User reported pushing the latest work to staging. Read-only verification only; no emails sent, credentials entered or records changed.

## Observed hosted results

- Official staging origin: https://irm-ministries-staging.vercel.app . Homepage, login, invitation setup and reset-password routes return HTTP 200.
- Administrator routes retain `Cache-Control: private, no-store` and `X-Robots-Tag: noindex, nofollow`.
- Served stylesheet `/assets/index-3zWb9B8o.css` includes Google Sans Flex, the neutral hero/Learn more styles, mobile profile tags and group-specific ink tokens. No old DM Sans font asset reference found.
- Fresh 390px browser renders of homepage and login show Google Sans Flex at Black 900 for main headings, no horizontal page overflow and no uncaught page errors.
- `user-management` and `username-login` preflight requests return 204 with the exact official staging origin allowed. This establishes route/CORS availability, not successful authentication or invitation delivery.
- Working tree was clean when verification began. Local HEAD is `e51065c`; exact Vercel deployment SHA has not been independently established.

## Next acceptance

Owner signs in as the intended System Operator; confirm account controls are available. Then verify the second account, fresh password recovery and a separately controlled invitation/setup/activation flow. Follow with member/service/attendance/giving/report/export reconciliation and backup/restore readiness. No production readiness or release approval is implied by this public smoke check.

CI lookup limitation: GitHub CLI is unavailable; unauthenticated GitHub Actions API lookup for local commit e51065c97f719618baedb0807024a7cafb184c4d returned 404. CI success/failure cannot be inferred from that response.
