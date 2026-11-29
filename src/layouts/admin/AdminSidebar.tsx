import { NavLink } from "react-router-dom";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { navigationGroups } from "./navigation";
import { SidebarAccount } from "./SidebarAccount";
import type { ReactNode } from "react";

export function AdminSidebar({
  collapsed = false,
  onToggle,
  onNavigate,
  headerAction,
}: {
  collapsed?: boolean;
  onToggle?: () => void;
  onNavigate?: () => void;
  headerAction?: ReactNode;
}) {
  return (
    <>
      <div className="shell-sidebar-brand">
        <span className="sidebar-brand-identity">
        <img
          className="sidebar-logo"
          src="/images/irm-logo.png"
          alt="IRM Ministries"
        />
        <span className={collapsed ? "sr-only" : "sidebar-brand-title"}>IRM Cupang</span>
        </span>
        {headerAction}
        {onToggle && (
          <button
            type="button"
            className="shell-icon-button"
            onClick={onToggle}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
          >
            {collapsed ? (
              <PanelLeftOpen size={20} aria-hidden="true" />
            ) : (
              <PanelLeftClose size={20} aria-hidden="true" />
            )}
          </button>
        )}
      </div>
      <nav aria-label="Workspace navigation" className="shell-navigation">
        {navigationGroups.map((group) => (
          <div className="shell-nav-group" key={group.title}>
            {group.items
              .filter((item) => item.to)
              .map(({ to, label, icon: Icon }) =>
                to ? (
                  <NavLink
                    key={label}
                    to={to}
                    end={to === "/admin"}
                    aria-label={label}
                    title={collapsed ? label : undefined}
                    onClick={onNavigate}
                  >
                    <Icon size={19} aria-hidden="true" />
                    <span className={collapsed ? "sr-only" : ""}>{label}</span>
                  </NavLink>
                ) : (
                  <span
                    key={label}
                    className="shell-planned"
                    title={collapsed ? label + " (planned)" : undefined}
                  >
                    <Icon size={19} aria-hidden="true" />
                    <span className={collapsed ? "sr-only" : ""}>
                      {label}
                      <small>Planned</small>
                    </span>
                  </span>
                ),
              )}
          </div>
        ))}
      </nav>
      <SidebarAccount collapsed={collapsed} />
    </>
  );
}
