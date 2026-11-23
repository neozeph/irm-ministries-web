import { groupClasses } from "../../ui/GroupTag";
import { Link } from "react-router-dom";
import { WorkspacePage } from "../../components/workspace/WorkspacePage";
import { Panel } from "../../ui/Panel";
import { QueryState } from "../../ui/QueryState";
import { useQuery } from "@tanstack/react-query";
import { loadGroupSummary } from "../../services/apiGroups";
import { loaderKey } from "../../utils/loaderKey";
import type { GroupSummary } from "./types";
import { categories } from "../members/types";
import { MemberAvatar } from "../members/components/MemberAvatar";
export function GroupsPage({
  loadGroups = loadGroupSummary,
}: {
  loadGroups?: () => Promise<GroupSummary[]>;
}) {
  const query = useQuery({queryKey:["member-groups",loaderKey(loadGroups)],queryFn:loadGroups});
  return (
    <WorkspacePage
      connected
      readOnly
      title="Groups"
      description="The five primary membership groups in your member directory."

    >
      <QueryState loading={query.isPending} error={query.isError ? "Membership groups could not be loaded. Check your access or connection." : undefined} retry={() => {void query.refetch();}} label="membership groups">
        <p className="field-hint mb-6">
          Each member belongs to one primary group. Manage assignments through
          the member directory.
        </p>
        <div className="groups-grid">
          {categories.map((group) => {
            const summary = query.data?.find(row => row.category === group);
            const members = summary?.sample ?? [];
            const total = summary?.total ?? 0;
            return (
              <Panel
                key={group}
                title={group}
                className="group-card"
                description={`${summary?.active ?? 0} active members`}
              >
                <p className={`group-count ${groupClasses[group]}`} aria-label={`${total} members`}>{total}</p>
                {total ? <div className="group-members">
                  {members.slice(0, 4).map((member, index) => (
                    <span key={member.id} className={index >= 2 ? "group-avatar-extra" : ""}><MemberAvatar member={member} /></span>
                  ))}
                  {total > 4 && <span className="group-meta group-overflow-desktop">+{total - 4}</span>}
                  {total > 2 && <span className="group-meta group-overflow-mobile">+{total - 2}</span>}
                </div> : <p className="group-meta group-empty">No members assigned</p>}
                <Link
                  className="text-link group-view-link"
                  to={`/admin/members?group=${encodeURIComponent(group)}`}
                >
                  View members
                </Link>
              </Panel>
            );
          })}
        </div>
      </QueryState>
    </WorkspacePage>
  );
}
