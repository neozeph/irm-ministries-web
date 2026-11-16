# Member detail routes

Status: implemented; component tests verified, authenticated browser review pending.

Route: /admin/members/:memberId under the existing administrator guard. Connected directory View links use UUID-only URLs, with no names or contact fields. Direct navigation/reload fetches one record through a current-approval check and RLS. Invalid UUIDs return a safe not-found state; transport/access failures show retry. No synthetic record is substituted.

The page owns edit/archive/restore actions, preserves revision-aware writes and pending-state protection, and links back to the directory. Missing records and changed access never render invented data. Per-ID component keys discard old state on URL changes. The demo directory retains its inline detail behavior for prototype tests; the connected directory routes to the detail page. No new database schema is needed.

Tests cover direct route loading, save/archive, not-found recovery, and directory href construction. Browser refresh, keyboard layout, and real-session persistence checks remain pending.

## Profile modal — November 12, 2026

The standalone member details page is removed. Connected Members View actions and dashboard member links open a shared MemberDetailsModal over the current page, preserving its filters and scroll position. The existing group-colored first/last initials avatar and darker border remain. Member profile reads retain loading, error/retry and not-found states. Editing replaces the viewer with the existing MemberForm dialog, then returns to the profile on cancel/save; there is only one active dialog. Archive/restore keeps existing revision-aware mutations. Close, Escape and backdrop dismissal return focus to the opener; busy operations prevent dismissal. Shared dialog backdrops blur the background by 6px.

Existing /admin/members/:memberId URLs remain compatible: Members renders behind the profile modal, and closing returns to /admin/members. No separate profile page is rendered. The isolated demo directory retains its existing preview behavior. No database, migration, authentication or deployment changes are needed.

Member row shortcut: double click a non-interactive cell to open the same viewer. Focused connected rows also support Enter and Space. Embedded action buttons/links keep their own behavior. Closing returns focus to the originating row. View through the action menu remains available.
