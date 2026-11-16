import { categories, type Member } from "../../members/types";

export function membershipOverview(members: Member[], now: Date) {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(now);
  const month = `${parts.find((p) => p.type === "year")!.value}-${parts.find((p) => p.type === "month")!.value}`;
  return {
    total: members.length,
    active: members.filter((m) => m.status === "active").length,
    archived: members.filter((m) => m.status === "archived").length,
    added: members.filter((m) => m.addedOn.startsWith(month)).length,
    month,
    categories: categories.map((category) => {
      const group = members.filter((member) => member.category === category);
      return {
        category,
        total: group.length,
        active: group.filter((m) => m.status === "active").length,
        inactive: group.filter((m) => m.status === "inactive").length,
        visitor: group.filter((m) => m.status === "visitor").length,
        archived: group.filter((m) => m.status === "archived").length,
      };
    }),
    recent: members
      .slice()
      .sort(
        (a, b) =>
          b.addedOn.localeCompare(a.addedOn) ||
          a.name.localeCompare(b.name) ||
          a.id.localeCompare(b.id),
      )
      .slice(0, 8),
  };
}
