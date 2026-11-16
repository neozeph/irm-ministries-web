import type { Category } from "../features/members/types";
export const groupClasses: Record<Category, string> = {
  Kababaihan: "group-kababaihan",
  Kalalakihan: "group-kalalakihan",
  YMO: "group-ymo",
  YWAP: "group-ywap",
  Kidz: "group-kidz",
};
export function GroupTag({ group }: { group: Category }) {
  return <span className={`group-tag ${groupClasses[group]}`}>{group}</span>;
}
