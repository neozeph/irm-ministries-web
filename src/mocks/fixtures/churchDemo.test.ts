import { expect, it } from "vitest";
import {
  demoMembers,
  demoSessions,
  demoAttendance,
  demoFunds,
  demoTransactions,
} from "./churchDemo";
import { categories } from "../../features/members/types";
import { loadMembers } from "../../features/members/data/members.repository";
it("keeps fixture references, subjects, uniqueness and totals coherent", () => {
  const members = new Set(demoMembers.map((m) => m.id)),
    sessions = new Set(demoSessions.map((s) => s.id)),
    funds = new Set(demoFunds.map((f) => f.id));
  expect(members.size).toBe(demoMembers.length);
  const subjects = new Set<string>();
  for (const member of demoMembers)
    expect(categories).toContain(member.category);
  for (const record of demoAttendance) {
    expect(sessions.has(record.sessionId)).toBe(true);
    if (record.kind === "member")
      expect(members.has(record.memberId)).toBe(true);
    else expect(record.submissionId).toMatch(/^DEMO-V/);
    const key =
      record.sessionId + ":" + (record.memberId ?? record.submissionId);
    expect(subjects.has(key)).toBe(false);
    subjects.add(key);
  }
  for (const t of demoTransactions) {
    expect(funds.has(t.fundId)).toBe(true);
    if (t.memberId) expect(members.has(t.memberId)).toBe(true);
    expect(Number.isSafeInteger(t.amountMinor)).toBe(true);
    expect(t.amountMinor).toBeGreaterThan(0);
  }
  expect(
    demoTransactions
      .filter((t) => t.status === "posted")
      .reduce((sum, t) => sum + t.amountMinor, 0),
  ).toBe(300000);
});
it("returns isolated records so a consumer cannot mutate shared fixtures", async () => {
  const records = await loadMembers();
  records[0].name = "Changed";
  expect((await loadMembers())[0].name).toBe("Demo Ana Santos");
});
