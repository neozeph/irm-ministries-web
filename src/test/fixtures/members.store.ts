import { demoMembers } from "./members";
import type { Member } from "../../features/members/types";
import {
  approvedCategory,
  normalizeName,
  validateMember,
  type MemberDraft,
} from "../../features/members/memberValidation";
let members: Member[] = structuredClone([...demoMembers]);
export function readDemoMembers(): Member[] {
  return structuredClone(members);
}
export function resetDemoMembers() {
  members = structuredClone([...demoMembers]);
}
export function saveDemoMember(draft: MemberDraft, id?: string): Member {
  if (Object.keys(validateMember(draft)).length)
    throw new Error("Invalid member details");
  const existing = id ? members.find((m) => m.id === id) : undefined;
  if (id && !existing) throw new Error("Member no longer exists");
  const member: Member = {
    id: existing?.id ?? "DEMO-" + crypto.randomUUID(),
    name: normalizeName(draft.name),
    category: approvedCategory(draft.category),
    addedOn: draft.addedOn,
    status: draft.status ?? existing?.status ?? "active",
    contactNumber: draft.contactNumber?.trim() ?? existing?.contactNumber,
    address: draft.address?.trim() ?? existing?.address,
  };
  members = existing
    ? members.map((m) => (m.id === id ? member : m))
    : [...members, member];
  return structuredClone(member);
}
export function deleteDemoMember(id: string) {
  if (!members.some((m) => m.id === id))
    throw new Error("Member no longer exists");
  members = members.filter((m) => m.id !== id);
}
export function setDemoMemberStatus(
  id: string,
  status: Member["status"],
): Member {
  const existing = members.find((m) => m.id === id);
  if (!existing) throw new Error("Member no longer exists");
  const member = { ...existing, status };
  members = members.map((m) => (m.id === id ? member : m));
  return structuredClone(member);
}
