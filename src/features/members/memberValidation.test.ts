import { expect, it, vi, afterEach } from "vitest";
import { validateMember, manilaToday, normalizeName } from "./memberValidation";
import {
  saveDemoMember,
  readDemoMembers,
  resetDemoMembers,
} from "../../test/fixtures/members.store";
afterEach(() => {
  vi.useRealTimers();
  resetDemoMembers();
});
it("uses the Philippine calendar date and rejects future or impossible dates", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-10T17:00:00Z"));
  expect(manilaToday()).toBe("2026-11-11");
  const draft = {
    name: "Demo Person",
    category: "YWAP",
    addedOn: "2026-11-11",
  };
  expect(validateMember(draft)).toEqual({});
  expect(
    validateMember({ ...draft, addedOn: "2026-11-12" }).addedOn,
  ).toBeTruthy();
  expect(
    validateMember({ ...draft, addedOn: "2026-02-30" }).addedOn,
  ).toBeTruthy();
  expect(
    validateMember({ ...draft, category: "invented" }).category,
  ).toBeTruthy();
  expect(normalizeName("  Demo   Person  ")).toBe("Demo Person");
});
it("keeps IDs stable, allows same-name people, and rejects invalid or missing edits", () => {
  const draft = {
    name: "Demo Ana Santos",
    category: "YWAP",
    addedOn: "2026-01-01",
  };
  const created = saveDemoMember(draft);
  expect(created.id).not.toBe("DEMO-M01");
  expect(
    saveDemoMember({ ...draft, name: "Demo Renamed" }, created.id).id,
  ).toBe(created.id);
  expect(() => saveDemoMember({ ...draft, name: " " })).toThrow();
  expect(() => saveDemoMember(draft, "missing")).toThrow();
  expect(readDemoMembers()).toHaveLength(11);
});
