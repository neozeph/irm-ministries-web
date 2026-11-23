import type { MemberRepository } from "../../features/members/data/repository.types";
import {
  deleteDemoMember,
  readDemoMembers,
  saveDemoMember,
  setDemoMemberStatus,
} from "./members.store";

// Explicitly injected by tests. Production Members never imports this fixture.
export const demoMembersRepository: MemberRepository = {
  list: readDemoMembers,
  save: saveDemoMember,
  setStatus: setDemoMemberStatus,
  remove: deleteDemoMember,
};
