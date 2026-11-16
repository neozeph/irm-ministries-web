import { categories, type Category, type Member } from "../../members/types";

export type MembershipFilters = {
  category: "" | Category;
  status: "" | Member["status"];
  from: string;
  through: string;
};
export const emptyMembershipFilters: MembershipFilters = {
  category: "",
  status: "",
  from: "",
  through: "",
};
export function membershipReport(
  members: Member[],
  filters: MembershipFilters,
) {
  const error =
    filters.from && filters.through && filters.from > filters.through
      ? "Start date must be on or before the end date."
      : "";
  const matches = error
    ? []
    : members.filter(
        (m) =>
          (!filters.category || m.category === filters.category) &&
          (!filters.status || m.status === filters.status) &&
          (!filters.from || m.addedOn >= filters.from) &&
          (!filters.through || m.addedOn <= filters.through),
      );
  return {
    error,
    matches: matches
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id)),
    rows: categories
      .filter((c) => !filters.category || c === filters.category)
      .map((category) => {
        const group = matches.filter((m) => m.category === category);
        return {
          category,
          total: group.length,
          active: group.filter((m) => m.status === "active").length,
          inactive: group.filter((m) => m.status === "inactive").length,
          visitor: group.filter((m) => m.status === "visitor").length,
          archived: group.filter((m) => m.status === "archived").length,
        };
      }),
  };
}
