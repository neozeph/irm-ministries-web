# Admin shell specification

Status: current milestone; frontend prototype only.

Purpose: provide predictable access to the six admin workspaces, with compact, accessible navigation. As a preview user, I can navigate, collapse the desktop sidebar, and open a modal drawer on narrow or short viewports.

Scope: existing routes and content, navigation state, layout, keyboard handling, and shared visual hierarchy. No authentication, records, CRUD, or Supabase operations.

Desktop: at width >=1024px and height >=640px, a fixed 232px sidebar can collapse to 76px. All six primary destinations stay visible; icons have accessible names and native title tooltips. Active links expose aria-current=page. Main content scrolls independently and adjusts its margin with the sidebar. Sidebar has no scrollbar.

Compact: below either threshold, use a drawer, including short desktop screens. Open focuses its close control; Escape, close, backdrop, and route selection dismiss it. Tab stays within the open drawer, background is inert, body scrolling is locked, and dismissal returns focus to the toggle. Breakpoint changes dismiss an open drawer safely. The compact drawer may scroll at extreme heights so links are never clipped; the no-scrollbar constraint applies to the desktop sidebar.

Navigation: preserve Fellowship groups and User management as noninteractive planned labels; never create new routes for them. No persistence is needed for collapse state in this milestone. Heading sizes are 24px on desktop and 22px on compact screens. Use existing semantic theme tokens and reduced-motion rules.

Acceptance: tests cover collapse/re-expand, icon accessible names, active route, main layout state, drawer open/dismiss, focus return/trap, route selection, and body scroll restoration. Test mocks control matchMedia; browser geometry is separate manual QA at 1440/1280/768/390/360px and short heights. No-match/loading/error record states belong to feature specs.

Dependencies: React Router, shared controls/theme, test environment. Risk: a jsdom test proves state and semantics, not rendered overflow or fixed positioning. Public site and authentication behavior must remain unchanged.
