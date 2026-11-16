import { readDemoMembers } from "../../members/data/members.store";
import {
  demoFunds,
  demoTransactions,
} from "../../../mocks/fixtures/churchDemo";
// Read-only async boundary; replace this adapter when backend access is approved.
export async function loadGiving() {
  return structuredClone({
    funds: demoFunds,
    transactions: demoTransactions,
    members: readDemoMembers(),
  });
}
