import { useState } from "react";
import { ClipboardCheck } from "lucide-react";
import { SelectField } from "../../ui/SelectField";
import { EmptyState } from "../../ui/EmptyState";
import { Link } from "react-router-dom";
import { WorkspacePage } from "../../components/workspace/WorkspacePage";
import { QueryState } from "../../ui/QueryState";
import { DataTable } from "../../ui/DataTable";
import { useDemoQuery } from "../../hooks/useDemoQuery";
import { formatMoney, formatDemoDate } from "../../utils/formatters";
import { loadDashboard } from "./data/dashboard.repository";

export function DashboardPage() {
  const query = useDemoQuery(loadDashboard);
  const d = query.data;
  const [period, setPeriod] = useState("");
  const sessions = (d?.sessions ?? []).filter(
    (s) => !period || s.date.startsWith(period),
  );
  const sessionIds = new Set(sessions.map((s) => s.id));
  const records = (d?.records ?? []).filter((r) => sessionIds.has(r.sessionId));
  const transactions = (d?.transactions ?? []).filter(
    (t) => !period || t.date.startsWith(period),
  );
  const total = transactions
    .filter((t) => t.status === "posted")
    .reduce((sum, t) => sum + t.amountMinor, 0);
  const periods = Array.from(
    new Set([
      ...(d?.sessions ?? []).map((s) => s.date.slice(0, 7)),
      ...(d?.transactions ?? []).map((t) => t.date.slice(0, 7)),
    ]),
  )
    .sort()
    .reverse();
  return (
    <WorkspacePage
      demo
      title="Dashboard"
      description="A coherent demonstration of your future church workspace."
    >
      <QueryState {...query}>
        <div className="demo-filters">
          <SelectField
            label="Demonstration period"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          >
            <option value="">All demonstration dates</option>
            {periods.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </SelectField>
        </div>
        <dl className="demo-metrics">
          <div>
            <dt>Total demo members</dt>
            <dd data-testid="dashboard-members">{d?.members.length}</dd>
          </div>
          <div>
            <dt>Active demo members</dt>
            <dd data-testid="dashboard-active">
              {d?.members.filter((m) => m.status === "active").length}
            </dd>
          </div>
          <div>
            <dt>Demo attendance entries</dt>
            <dd>{records.length}</dd>
          </div>
          <div>
            <dt>Demo posted giving (PHP)</dt>
            <dd data-testid="dashboard-giving">{formatMoney(total)}</dd>
          </div>
        </dl>
        <section className="panel">
          <div className="panel-heading">
            <h2>Demonstration session attendance</h2>
            <Link to="/admin/attendance">Open attendance</Link>
          </div>
          {sessions.length ? (
            <DataTable
              label="Demonstration session summaries"
              headers={["Session", "Date", "Members", "Visitors"]}
            >
              {sessions.map((s) => (
                <tr key={s.id}>
                  <th scope="row">{s.title}</th>
                  <td>{formatDemoDate(s.date)}</td>
                  <td>
                    {
                      records.filter(
                        (r) => r.sessionId === s.id && r.kind === "member",
                      ).length
                    }
                  </td>
                  <td>
                    {
                      records.filter(
                        (r) => r.sessionId === s.id && r.kind === "visitor",
                      ).length
                    }
                  </td>
                </tr>
              ))}
            </DataTable>
          ) : (
            <EmptyState
              icon={ClipboardCheck}
              title="No sessions in this period"
            >
              Choose another demonstration period.
            </EmptyState>
          )}
        </section>
        <section className="panel demo-details">
          <h2>Recent demonstration activity</h2>
          <ul className="demo-session-list">
            {transactions
              .slice()
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((t) => (
                <li key={t.id}>
                  <span>
                    {t.id} &middot; {t.status} contribution &middot;{" "}
                    {formatDemoDate(t.date)}
                  </span>
                  <span>{formatMoney(t.amountMinor)}</span>
                </li>
              ))}
          </ul>
        </section>
        <nav aria-label="Feature shortcuts" className="demo-shortcuts">
          <Link to="/admin/members">Open members</Link>
          <Link to="/admin/giving">Open giving</Link>
          <Link to="/admin/reports">Open reports</Link>
        </nav>
      </QueryState>
    </WorkspacePage>
  );
}
