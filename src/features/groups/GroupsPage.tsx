import { groupClasses } from "../../ui/GroupTag";
import { Link } from "react-router-dom";
import { WorkspacePage } from "../../components/workspace/WorkspacePage";
import { Panel } from "../../ui/Panel";
import { QueryState } from "../../ui/QueryState";
import { supabaseMembersRepository } from "../../services/apiMembers";
import { categories } from "../members/types";
import { useMembers } from "../members/useMembers";
import { MemberAvatar } from "../members/components/MemberAvatar";
import type { MemberRepository } from "../members/data/repository.types";
export function GroupsPage({
  repository = supabaseMembersRepository,
}: {
  repository?: MemberRepository;
}) {
  const query = useMembers(repository, true);
  return (
    <WorkspacePage
      connected
      readOnly
      title="Groups"
      description="The five primary membership groups in your member directory."

    >
      <QueryState {...query} label="membership groups">
        <p className="field-hint mb-6">
          Each member belongs to one primary group. Manage assignments through
          the member directory.
        </p>
        <div className="groups-grid">
          {categories.map((group) => {
            const members = (query.data ?? []).filter(
              (member) => member.category === group,
            );
            return (
              <Panel
                key={group}
                title={group}
                className="group-card"
                description={`${members.filter(m => m.status === "active").length} active members`}
              >
                <p className={`group-count ${groupClasses[group]}`} aria-label={`${members.length} members`}>{members.length}</p>
                {members.length ? <div className="group-members">
                  {members.slice(0, 4).map((member, index) => (
                    <span key={member.id} className={index >= 2 ? "group-avatar-extra" : ""}><MemberAvatar member={member} /></span>
                  ))}
                  {members.length > 4 && <span className="group-meta group-overflow-desktop">+{members.length - 4}</span>}
                  {members.length > 2 && <span className="group-meta group-overflow-mobile">+{members.length - 2}</span>}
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
