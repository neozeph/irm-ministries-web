import { expect, it } from "vitest";
import type { Member } from "../../members/types";
import { membershipOverview } from "./membershipOverview";

it("uses the Manila month across a UTC year boundary and includes archived additions", () => {
  const members: Member[] = [
    {
      id: "old",
      name: "Older",
      category: "Kidz",
      status: "active",
      addedOn: "2026-12-31",
    },
    {
      id: "new",
      name: "Newer",
      category: "YMO",
      status: "archived",
      addedOn: "2027-01-01",
    },
  ];
  const overview = membershipOverview(
    members,
    new Date("2026-12-31T16:01:00Z"),
  );
  expect(overview.month).toBe("2027-01");
  expect(overview.added).toBe(1);
  expect(overview.categories.reduce((total, row) => total + row.total, 0)).toBe(
    overview.total,
  );
  expect(
    overview.categories.reduce((total, row) => total + row.active, 0),
  ).toBe(overview.active);
  expect(
    overview.categories.reduce((total, row) => total + row.archived, 0),
  ).toBe(overview.archived);
});
it("limits recent additions to eight without mutating source order and resolves tied dates/names by ID", () => {
  const members: Member[] = Array.from({ length: 10 }, (_, index) => ({
    id: `${index}`,
    name: "Same name",
    category: "YWAP",
    status: "active",
    addedOn: "2026-11-01",
  }));
  members.reverse();
  const overview = membershipOverview(
    members,
    new Date("2026-11-11T00:00:00Z"),
  );
  expect(overview.recent.map((m) => m.id)).toEqual([
    "0",
    "1",
    "2",
    "3",
    "4",
    "5",
    "6",
    "7",
  ]);
  expect(members[0].id).toBe("9");
});
