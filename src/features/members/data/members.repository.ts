import {
  readDemoMembers,
  saveDemoMember,
  setDemoMemberStatus,
} from "./members.store";
export async function loadMembers() {
  return readDemoMembers();
}
export const membersRepository = {
  save: saveDemoMember,
  setStatus: setDemoMemberStatus,
  list: readDemoMembers,
};
