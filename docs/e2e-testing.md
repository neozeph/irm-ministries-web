# End-to-end testing

Use [the church browser testing guide](testing/e2e.md) for setup, commands, coverage, and staging boundaries. It is the authoritative E2E guide for this repository.

The previous Clio/Convex instructions described a different project and do not apply to this Supabase church management system.

- Local regression: `npm run test:e2e` uses fictional HTTP fixtures and blocks external requests.
- Real staging: follow the separate setup and approval boundaries in the linked guide. Local mocked tests do not prove database authorization or provider delivery.
- Delivery: follow [feature-workflow.md](feature-workflow.md), including a failing regression check before implementation and verification before completion.
