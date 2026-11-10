import { useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { ArrowUpRight, ChartNoAxesCombined, ClipboardCheck, HandCoins, LayoutDashboard, Menu, Settings, UserRound, Users, UsersRound, X } from "lucide-react";
import { Brand } from "../components/Brand";

const groups = [
  { title: "Overview", items: [{ to: "/admin", label: "Dashboard", icon: LayoutDashboard }] },
  { title: "Church management", items: [
    { to: "/admin/members", label: "Members", icon: Users },
    { to: null, label: "Fellowship groups", icon: UsersRound },
    { to: "/admin/attendance", label: "Attendance", icon: ClipboardCheck },
  ] },
  { title: "Administration", items: [
    { to: "/admin/giving", label: "Giving", icon: HandCoins },
    { to: "/admin/reports", label: "Reports", icon: ChartNoAxesCombined },
  ] },
  { title: "System", items: [
    { to: null, label: "User management", icon: UserRound },
    { to: "/admin/settings", label: "Settings", icon: Settings },
  ] },
];

export function AdminLayout() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const title = groups.flatMap(group => group.items).find(item => item.to === pathname.replace(/\/$/, ""))?.label ?? "Dashboard";
  const date = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(new Date());
  return <>
    <a className="skip-link" href="#admin-content">Skip to workspace content</a>
    <div className="admin-mobile-header"><Brand /><button className="menu-toggle" ref={toggle} type="button" aria-expanded={open} aria-controls="admin-sidebar" onClick={() => setOpen(!open)}>
      {open ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}{open ? "Close" : "Menu"}
    </button></div>
    <div className="admin">
      <aside id="admin-sidebar" className={"sidebar" + (open ? " is-open" : "")} onKeyDown={event => { if (event.key === "Escape") { setOpen(false); toggle.current?.focus(); } }}>
        <div className="side-brand"><Brand /><p>Church workspace</p></div>
        <nav aria-label="Workspace navigation">{groups.map(group => <div className="nav-group" key={group.title}>
          <h2>{group.title}</h2>
          {group.items.map(({ to, label, icon: Icon }) => to ? <NavLink key={label} to={to} end={to === "/admin"} onClick={() => setOpen(false)}><Icon size={19} aria-hidden="true" /><span>{label}</span></NavLink>
            : <span key={label} className="planned-nav"><Icon size={19} aria-hidden="true" /><span>{label}</span><small>Planned</small></span>)}
        </div>)}</nav>
        <div className="sidebar-footer"><UserRound size={20} aria-hidden="true" /><div><b>Workspace preview</b><small>Authentication not connected</small></div></div>
      </aside>
      <div className="admin-main">
        <header className="topbar"><span>Workspace <span aria-hidden="true">/</span> <b>{title}</b></span><Link to="/">Public website <ArrowUpRight size={16} aria-hidden="true" /></Link></header>
        <main className="admin-content" id="admin-content" tabIndex={-1}><Outlet /></main>
        <footer className="admin-foot"><span>IRM Ministries Cupang</span><span>{date}</span></footer>
      </div>
    </div>
  </>;
}
