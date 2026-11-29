import { MemberProfileLink } from "../members/components/MemberProfileLink";
import { lazy, Suspense, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { analyticsRepository } from "../../services/apiAnalytics";
import { supabaseMembersRepository } from "../../services/apiMembers";
import { useMemberMutations } from "../members/useMemberMutations";
import { MemberForm } from "../members/components/MemberForm";
import { MemberAvatar } from "../members/components/MemberAvatar";
import { StatusBadge } from "../../ui/StatusBadge";
import { Panel } from "../../ui/Panel";
import { Button } from "../../ui/Button";
import { ChartBoundary } from "../../ui/ChartBoundary";
import { formatMoney, formatCompactMoney, formatDemoDate } from "../../utils/formatters";
import { loaderKey } from "../../utils/loaderKey";
import type { AnalyticsRepository } from "../reports/analyticsTypes";
import type { MemberRepository } from "../members/data/repository.types";

const BarChart = lazy(() => import("../../ui/Charts").then(module => ({ default: module.BarChart })));
const LineChart = lazy(() => import("../../ui/Charts").then(module => ({ default: module.LineChart })));

export function ChurchDashboard({
  repository = analyticsRepository,
  memberRepository = supabaseMembersRepository,
}: {
  repository?: AnalyticsRepository;
  memberRepository?: MemberRepository;
}) {
  const query = useQuery({
    queryKey: ["church-analytics", "dashboard", loaderKey(repository)],
    queryFn: () => repository.dashboard(),
  });
  const [adding, setAdding] = useState(false),
    [error, setError] = useState("");
  const mutations = useMemberMutations(memberRepository);
  if (query.isPending) return <p role="status">Loading dashboard…</p>;
  if (query.isError || !query.data)
    return (
      <div role="alert">
        Dashboard could not be loaded.{" "}
        <Button onClick={() => void query.refetch()}>Retry</Button>
      </div>
    );
  const d = query.data;
  const attendance = d.attendanceComparison;
  const giving = d.givingComparison;
  const tone = (change: number | null | undefined) => change == null || change === 0 ? "neutral" : change > 0 ? "positive" : "negative";
  const attendanceHint = attendance
    ? attendance.current == null || attendance.previous == null || attendance.change == null ? null
      : attendance.change === 0 ? "Same as previous Sunday"
      : `${Math.abs(attendance.change!)} ${attendance.change! > 0 ? "more" : "fewer"} than previous Sunday`
    : null;
  const givingHint = giving
    ? giving.current == null || giving.previous == null || giving.change == null ? null
      : giving.change === 0 ? "Same as the comparison period"
      : `${formatMoney(Math.round(Math.abs(giving.change!) * 100))} ${giving.change! > 0 ? "more" : "less"} than the comparison period`
    : null;

  return (
    <>
      <h1 className="sr-only">Dashboard</h1>
      <section className="church-welcome" aria-label="Church welcome">
        <div>
          <p>
            {new Intl.DateTimeFormat("en-PH", {
              dateStyle: "full",
              timeZone: "Asia/Manila",
            }).format(new Date(d.date + "T00:00:00+08:00"))}
          </p>
          <h2>{d.church.church_name}</h2>
          <div className="workspace-actions">
            <Link className="btn secondary" to="/admin/attendance">
              Take Attendance
            </Link>
            <Button
              onClick={() => {
                setError("");
                setAdding(true);
              }}
            >
              Add Member
            </Button>
          </div>
        </div>
      </section>
      <dl className="dashboard-stats">
        {[
          {
            label: "Members",
            value: d.members,
            hint: `${d.activeMembers} Active`,
            href: "/admin/members", tone: "neutral",
          },
          {
            label: "Sunday Attendance",
            value: attendance ? attendance.current ?? "—" : d.weekAttendance ?? "—",
            hint: attendance ? attendanceHint : d.latestSunday && d.latestSunday.records > 0 && d.attendanceChange != null
              ? d.attendanceChange === 0 ? "Same as previous service" : `${Math.abs(d.attendanceChange)} ${d.attendanceChange > 0 ? "more" : "fewer"} than previous service` : null,
            href: "/admin/attendance", tone: attendance ? tone(attendance.change) : d.latestSunday && d.latestSunday.records > 0 && d.attendanceChange !== null ? d.attendanceChange > 0 ? "positive" : d.attendanceChange < 0 ? "negative" : "neutral" : "neutral",
          },
          {
            label: "Visitors",
            value: d.monthlyVisitors,
            hint: "Registered visitor this month",
            href: "/admin/members", tone: "neutral",
          },
          {
            label: "Total Giving This Month",
            value: giving ? giving.current === null ? "—" : formatCompactMoney(Math.round(giving.current * 100)) : formatCompactMoney(Math.round(d.monthGiving * 100)),
            hint: givingHint,
            href: "/admin/giving", tone: tone(giving?.change),
          },
        ].map(({ label, value, hint, href, tone }) => (
          <div className="dashboard-stat" key={label}>
            <div>
              <dt><Link to={href}>{label}</Link></dt>
              <dd>{value}</dd>
              {hint && <p className={`metric-trend metric-trend--${tone}`}>{hint}</p>}
            </div>
          </div>
        ))}
      </dl>

      <div className="workspace-grid dashboard-detail-grid">
        <Panel title="Attendance Trend per Service">
          <div className="attendance-chart-slot">
          <ChartBoundary>
          <Suspense fallback={<div className="chart-loading attendance-chart-loading" role="status">Loading attendance chart…</div>}>
          <BarChart
            label="Attendance Trend per Service"
            data={
              d.attendanceTrend.some(
                (s) => s.records === undefined || s.records > 0,
              )
                ? d.attendanceTrend
                    .slice()
                    .reverse()
                    .map((s) => ({
                      label: formatDemoDate(s.date),
                      value: s.count,
                    }))
                : []
            }
          />
          </Suspense>
          </ChartBoundary>
          </div>
        </Panel>
        <Panel
          title="Recent Members"
          action={
            <Link to="/admin/members" className="text-link">
              View all
            </Link>
          }
        >
          <ul className="recent-member-list">
            {d.recentMembers.map((m) => (
              <li key={m.id}>
                <MemberProfileLink memberId={m.id} repository={memberRepository}>
                  <MemberAvatar
                    member={{
                      id: m.id,
                      name: m.name,
                      category: m.group,
                    }}
                  />
                  <div>
                    <strong>{m.name}</strong>
                    <small>{formatDemoDate(m.date)}</small>
                  </div>
                  <span
                    className={`recent-member-status ${m.status === "active" ? "is-active" : ""}`}
                  >
                    <StatusBadge value={m.status} />
                  </span>
                </MemberProfileLink>
              </li>
            ))}
          </ul>
          {!d.recentMembers.length && <p>No registered members.</p>}
        </Panel>
      </div>
      <Panel title="Giving Records" className="mt-6">
        <div className="giving-chart-slot">
        <ChartBoundary>
        <Suspense fallback={<div className="chart-loading giving-chart-loading" role="status">Loading giving chart…</div>}>
        <LineChart label="Giving Records" data={d.givingTrend} />
        </Suspense>
        </ChartBoundary>
        </div>
      </Panel>
      {adding && (
        <MemberForm
          demo={false}
          busy={mutations.busy}
          error={error}
          onCancel={() => setAdding(false)}
          onSave={async (draft) => {
            try {
              await mutations.save.mutateAsync({ draft });
              setAdding(false);
            } catch {
              setError("Save could not be confirmed. Reload before retrying.");
            }
          }}
        />
      )}
    </>
  );
}
