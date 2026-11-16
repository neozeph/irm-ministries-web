import { attendanceDemoRepository } from "../../attendance/data/attendance.store";
import { readDemoMembers } from "../../members/data/members.store";
import {
  demoFunds,
  demoTransactions,
} from "../../../mocks/fixtures/churchDemo";
// Read-only async boundary; replace this adapter when backend access is approved.
export async function loadDashboard() {
  return structuredClone({
    members: readDemoMembers(),
    sessions: attendanceDemoRepository.snapshot().sessions,
    records: attendanceDemoRepository.snapshot().records,
    funds: demoFunds,
    transactions: demoTransactions,
  });
}
