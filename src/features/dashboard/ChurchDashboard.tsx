import { MemberProfileLink } from "../members/components/MemberProfileLink";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Users, ClipboardCheck, HandCoins, UserRoundPlus } from "lucide-react";
import { analyticsRepository } from "../../services/apiAnalytics";
import { supabaseMembersRepository } from "../../services/apiMembers";
import { useMemberMutations } from "../members/useMemberMutations";
import { MemberForm } from "../members/components/MemberForm";
import { MemberAvatar } from "../members/components/MemberAvatar";
import { StatusBadge } from "../../ui/StatusBadge";
import { Panel } from "../../ui/Panel";
import { Button } from "../../ui/Button";
import { BarChart, LineChart } from "../../ui/Charts";
import { formatMoney, formatCompactMoney, formatDemoDate } from "../../utils/formatters";
import { loaderKey } from "../../hooks/useDemoQuery";
import type { AnalyticsRepository } from "../reports/analyticsTypes";
import type { MemberRepository } from "../members/data/repository.types";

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
            Icon: Users,
          },
          {
            label: "Sunday Attendance",
            value: d.weekAttendance ?? "?",
            hint:
              d.latestSunday === null
                ? "No completed Sunday services"
                : d.latestSunday?.records === 0
                  ? "No attendance recorded for this service"
                  : d.attendanceChange === null
                    ? "No previous service to compare"
                    : `${d.attendanceChange >= 0 ? "+" : ""}${d.attendanceChange} latest vs previous service`,
            Icon: ClipboardCheck,
          },
          {
            label: "Visitors",
            value: d.monthlyVisitors,
            hint: "Registered visitor this month",
            Icon: UserRoundPlus,
          },
          {
            label: "Total Giving This Month",
            value: formatCompactMoney(Math.round(d.monthGiving * 100)),
            hint: `${formatMoney(Math.round(d.lastMonthGiving * 100))} last month`,
            Icon: HandCoins,
          },
        ].map(({ label, value, hint, Icon }) => (
          <div className="dashboard-stat" key={label}>
            <span className="stat-icon">
              <Icon size={44} aria-hidden="true" />
            </span>
            <div>
              <dt>{label}</dt>
              <dd>{value}</dd>
              <p>{hint}</p>
            </div>
          </div>
        ))}
      </dl>

      <div className="workspace-grid dashboard-detail-grid">
        <Panel title="Attendance Trend per Service">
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
                      status: m.status,
                      addedOn: m.date,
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
        <LineChart label="Giving Records" data={d.givingTrend} />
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
