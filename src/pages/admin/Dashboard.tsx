import { useState } from "react";
import { Activity, ArrowRight, CalendarDays, ClipboardCheck, Info, Users, UsersRound } from "lucide-react";
import { Link } from "react-router-dom";
import { EmptyState } from "../../components/EmptyState";

const metrics = [
  { label: "Total members", icon: Users }, { label: "Active members", icon: Users },
  { label: "Recent attendance", icon: ClipboardCheck }, { label: "Fellowship groups", icon: UsersRound },
];

export function Dashboard() {
  const [period, setPeriod] = useState("This month");
  return <div className="dashboard">
    <div className="dashboard-heading"><h1>Your church, at a glance.</h1><p>Welcome to the IRM Ministries Cupang workspace.</p></div>
    <div className="preview-notice" role="note"><Info size={20} aria-hidden="true" /><p><strong>You're viewing the frontend preview.</strong> Church records are not connected. Values below are unavailable, not zero.</p></div>
    <dl className="dashboard-metrics" aria-label="Church statistics">{metrics.map(({ label, icon: Icon }) => <div key={label}>
      <dt><Icon size={19} aria-hidden="true" />{label}</dt><dd><span aria-label="Not available">&mdash;</span><small>Not connected</small></dd>
    </div>)}</dl>
    <div className="dashboard-grid">
      <section className="workspace-panel attendance-overview" aria-labelledby="attendance-title">
        <div className="panel-heading"><div><h2 id="attendance-title">Attendance overview</h2><p>A clearer picture of your gatherings.</p></div><label className="period-control"><span className="sr-only">Attendance period</span><select value={period} onChange={event => setPeriod(event.target.value)}><option>This month</option><option>Last month</option><option>This year</option></select></label></div>
        <EmptyState icon={ClipboardCheck} title="Attendance records aren't connected yet">{period}: verified records will appear here when attendance management is available.</EmptyState>
        <Link className="panel-link" to="/admin/attendance">View attendance workspace <ArrowRight size={17} aria-hidden="true" /></Link>
      </section>
      <section className="workspace-panel" aria-labelledby="activity-title"><div className="panel-heading"><div><h2 id="activity-title">Recent activity</h2><p>Updates across your church workspace.</p></div></div><EmptyState icon={Activity} title="Activity will appear here">Member updates and administrative changes will be listed once activity logging is connected.</EmptyState></section>
    </div>
    <section className="workspace-next" aria-labelledby="workspace-next-title"><h2 id="workspace-next-title">Where would you like to begin?</h2><div>{[
      { title: "Members", text: "Open the directory workspace", to: "/admin/members", icon: Users },
      { title: "Attendance", text: "Open the check-in workspace", to: "/admin/attendance", icon: ClipboardCheck },
      { title: "Reports", text: "Explore the reporting workspace", to: "/admin/reports", icon: CalendarDays },
    ].map(({ title, text, to, icon: Icon }) => <Link key={to} to={to}><Icon size={22} aria-hidden="true" /><span><b>{title}</b><small>{text}</small></span><ArrowRight size={18} aria-hidden="true" /></Link>)}</div></section>
  </div>;
}
