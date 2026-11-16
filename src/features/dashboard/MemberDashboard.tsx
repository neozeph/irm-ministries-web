import { MemberProfileLink } from "../members/components/MemberProfileLink";
import { Link } from "react-router-dom";
import { Users } from "lucide-react";
import { WorkspacePage } from "../../components/workspace/WorkspacePage";
import { QueryState } from "../../ui/QueryState";
import { Button } from "../../ui/Button";
import { DataTable } from "../../ui/DataTable";
import { EmptyState } from "../../ui/EmptyState";
import { StatusBadge } from "../../ui/StatusBadge";
import { formatDemoDate } from "../../utils/formatters";
import { supabaseMembersRepository } from "../../services/apiMembers";
import { useMembers } from "../members/useMembers";
import type { MemberRepository } from "../members/data/repository.types";
import { StatCard } from "../../ui/StatCard";
import { MemberAvatar } from "../members/components/MemberAvatar";
import { membershipOverview } from "./data/membershipOverview";

export function MemberDashboard({
  repository = supabaseMembersRepository,
  now = new Date(),
}: {
  repository?: MemberRepository;
  now?: Date;
}) {
  const query = useMembers(repository, true);
  const overview = membershipOverview(query.data ?? [], now);
  return (
    <WorkspacePage
      connected
      readOnly
      title="Dashboard"
      description="Current membership and recent additions from your saved member directory."
    >
      <QueryState {...query} label="membership overview">
        <div className="dashboard-intro">
          <nav aria-label="Membership shortcuts" className="demo-shortcuts">
            <Link to="/admin/members">Manage members</Link>
            <Link to="/admin/reports">Open membership reports</Link>
          </nav>

          <p>
            Membership overview · Current month: {overview.month} (Asia/Manila)
          </p>
          <Button
            variant="secondary"
            loading={query.refreshing}
            onClick={query.retry}
          >
            Refresh overview
          </Button>
        </div>
        <dl className="demo-metrics">
          <StatCard
            label="Total members"
            value={overview.total}
            testId="overview-total"
          />
          <StatCard
            label="Active members"
            value={overview.active}
            testId="overview-active"
          />
          <StatCard
            label="Archived members"
            value={overview.archived}
            testId="overview-archived"
          />
          <StatCard
            label="Added this month"
            value={overview.added}
            testId="overview-added"
          />
        </dl>
        {overview.total === 0 ? (
          <EmptyState icon={Users} title="No members yet">
            Add your first approved member in the directory to start building
            your membership overview.
          </EmptyState>
        ) : (
          <div className="workspace-grid">
            <section className="panel">
              <div className="panel-heading">
                <h2>Membership by group</h2>
                <Link to="/admin/reports">View membership report</Link>
              </div>
              <DataTable
                label="Membership by category"
                headers={["Group", "Total", "Active"]}
              >
                {overview.categories.map((row) => (
                  <tr key={row.category}>
                    <th scope="row">{row.category}</th>
                    <td>{row.total}</td>
                    <td>{row.active}</td>
                  </tr>
                ))}
              </DataTable>
            </section>
            <section className="panel">
              <div className="panel-heading">
                <h2>Recently added members</h2>
                <p>The eight latest additions, including archived members.</p>
              </div>
              <DataTable
                label="Recently added members"
                headers={["Member", "Group", "Status", "Date added"]}
              >
                {overview.recent.map((member) => (
                  <tr key={member.id}>
                    <th scope="row">
                      <span className="member-identity">
                        <MemberAvatar member={member} />
                        <MemberProfileLink memberId={member.id} repository={repository}>
                          {member.name}
                        </MemberProfileLink>
                      </span>
                    </th>
                    <td>{member.category}</td>
                    <td>
                      <StatusBadge value={member.status} />
                    </td>
                    <td>{formatDemoDate(member.addedOn)}</td>
                  </tr>
                ))}
              </DataTable>
            </section>
          </div>
        )}
        <p className="field-hint">
          Attendance is managed separately by service. Giving remains a
          demonstration and is not included in this overview.
        </p>
      </QueryState>
    </WorkspacePage>
  );
}
