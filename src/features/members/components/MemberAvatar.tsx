import { groupClasses } from "../../../ui/GroupTag";
import type { Member } from "../types";
import { memberInitials } from "../memberPresentation";
export function MemberAvatar({ member }: { member: Pick<Member, "id" | "name" | "category"> }) {
  return (
    <span
      aria-hidden="true"
      className={`member-avatar ${groupClasses[member.category]}`}
    >
      {memberInitials(member.name)}
    </span>
  );
}
