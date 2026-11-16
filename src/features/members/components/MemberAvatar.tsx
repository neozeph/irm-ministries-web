import { groupClasses } from "../../../ui/GroupTag";
import type { Member } from "../types";
import { memberInitials } from "../memberPresentation";
export function MemberAvatar({ member }: { member: Member }) {
  return (
    <span
      aria-hidden="true"
      className={`member-avatar ${groupClasses[member.category]}`}
    >
      {memberInitials(member.name)}
    </span>
  );
}
