# Spec 013: Refresh analytics after service creation

**Status:** Verified locally, uncommitted. No migration required.

**Beginner explanation:** A new service changes more than the Attendance list. It can also change service totals in Reports and the latest completed Sunday on the dashboard. Marking those saved queries outdated after confirmed creation keeps the screens consistent without a manual reload.

## Checklist

- [x] 013.1 Add analytics invalidation to confirmed service creation, alongside existing service detail caching and service-page invalidation. Preserve cache-epoch protection and no automatic write retries.
- [x] 013.2 Prove existing cached dashboard/report queries refresh after success, remain unchanged after failure, and stay cleared after a late success following logout. Observe the missing refresh fail before implementation.
- [x] 013.3 Verify phone/desktop real-SQL flows: prime dashboard/report, create a completed Sunday service, revisit without reload, and observe correct Services Held and Sunday attendance states.
- [x] 013.4 Review current mutation dependencies for another missing summary refresh, without expanding into unrelated cleanup. Record the reviewed paths.
- [x] 013.5 Complete targeted/full regressions, both typechecks, build and independent review. Leave uncommitted, no migration.

## Plan and design

1. Add focused cache tests beside existing attendance component tests, using the actual useCreateService hook with non-expiring dashboard/report query caches. Add real-SQL browser scenarios at 390 px and 1440 px with literal expected zero/one totals. Run red.
2. Reuse the existing church-analytics query prefix in the guarded creation onSuccess callback. No new abstraction or changes to SQL/write authorization, UI, exports or query payloads.
3. Verify failures and late results never invalidate/repopulate private state. Review member, attendance-save, Giving and Settings mutation invalidations to close the identified consistency pass.
4. Run regressions/review, then update evidence. No credentials, hosted writes, commit, push or deployment.

## Evidence boundary

No schema migration is needed. Earlier pending migrations and hosted acceptance remain separate. Local fictional Auth and embedded SQL do not certify the hosted gateway.

## Evidence

- Before the fix, the creation-hook cache test failed because cached dashboard/report versions stayed unchanged. The desktop browser independently showed an inserted SQL service while the cached report still displayed zero Services Held.
- Added one analytics-prefix invalidation inside the existing confirmed-creation callback, after its private-cache epoch guard. Existing detail caching, service-page refresh and no-retry behavior remain.
- All 13 attendance component tests and both new phone/desktop browser scenarios passed after the fix. A newly created completed Sunday changes the report service count from zero to one and the dashboard from unknown Sunday attendance to zero with its existing no-records explanation.
- Failed creation does not refetch analytics. Late creation after clearing private state restores neither detail/analytics cache data nor success feedback.
- Dependency review: member mutations invalidate analytics after Spec 012; attendance saves invalidate roster, service pages and analytics; Giving mutations invalidate receipts and analytics; Settings profile/restore/erase use the guarded run helper that invalidates dependent queries. No other missing summary refresh was identified in those reviewed paths.

- Final regression: 452 tests across 61 files passed; all 90 browser scenarios passed, including both new service-cache scenarios. Application and runtime typechecks, production build and whitespace checks passed.
- Independent source review found no blocking issues and confirmed the success-only refresh stays behind the private-cache epoch guard. No hosted writes, migration, commit or deployment was performed.
