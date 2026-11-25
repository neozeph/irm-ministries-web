# 016: Admin clarity and responsive actions

Date: November 24, 2026. Local changes only. No hosted deployment or account changes.

## Outcome

Keep the jade/ivory identity and existing permissions. Make forms easier to use, dashboard comparisons understandable, and mobile row actions reachable.

- [x] Add eye controls to password fields without custom adornments. Existing invitation setup controls remain intact. Controls preserve values, use button semantics, announce show/hide state, and never submit the form.
- [x] Separate recovery links from form submit buttons by 24px.
- [x] Remove oversized dashboard metric icons and link metric labels to relevant records.
- [x] Color attendance increases green, decreases red, and equal/missing comparisons neutral. Retain explanatory text alongside color.
- [x] Label attendance as previous-service comparison. This is not necessarily the previous calendar week.
- [x] Keep giving neutral and name its full-previous-month baseline. The API does not supply an equivalent month-to-date comparison or distinguish missing giving data from zero.
- [x] Right-align final action columns. On mobile, keep account name/status/Manage visible and move secondary dates into Manage details.
- [x] Explain invitation, password setup, acceptance, and separate operator activation inside Account help. Clarify that member records do not create login accounts.
- [x] Replace internal invitation state names with understandable labels while preserving underlying state and authorization checks.
- [x] Focused authentication/account tests: 35 passing. Password visibility test verifies round-trip value preservation and button state.
- [x] Production build and application/E2E typecheck pass.
- [x] 31 browser regression checks and 8 new responsive/behavior checks pass. Login/account layouts checked at 360/390/768/1440px. Attendance increase/decrease/equal/missing states verified. Screenshots inspected for mobile login, account management, and dashboard. Local socket restriction resolved by running fixture browser checks outside the sandbox.
- [ ] Hosted deployment and real email-delivery acceptance.

## Performance plan, in order

1. Capture production-build baselines on a slow mobile connection for public home, login, dashboard, services, and users. Record main-content load, interaction response, layout shifts, requests and database latency. Compare cold and cached navigation.
2. Preserve current route splitting, 30-second query freshness, server pagination, bounded summary requests, debounced account search, and export-on-demand imports. Do not add redundant caching.
3. Investigate charts first if dashboard JavaScript blocks interaction: the current production chart chunk is about 425 KB, 122 KB compressed. This is a bundle observation, not proof of a user-visible bottleneck. Defer charts only after comparing summary readiness and chart-ready time before/after.
4. Profile refresh transitions and reserve loading space where layout shifts are measured. Keep confirmed save states and private-cache clearing intact.
5. Optimize images/fonts or database queries only where measured waterfalls identify them as the bottleneck. Compare before/after on the same device/data/network.
6. Target LCP <=2.5s, INP <=200ms, CLS <=0.1. Lab checks cannot substitute for field measurements.

## Future analytics contract

Calendar-week comparisons need matching completed Sunday periods, with dates and explicit missing-record flags. Giving needs equivalent elapsed periods and recorded-data flags. Member/visitor historical comparisons need genuine baselines. Do not invent these values from current totals, or treat unknown as zero. These are separate data-contract changes, not part of the current source-only UI refinement.

## References

- [Planning Center attendance reports](https://help.planningcenter.com/en/139347-attendance-reports.html): summaries lead to attendance details.
- [Breeze users and roles](https://support.breezechms.com/hc/en-us/articles/360036061333-Getting-Started-With-Users-Roles): staged invitations and explicit account access.
- [Core Web Vitals](https://developers.google.com/search/docs/appearance/core-web-vitals): performance targets.
