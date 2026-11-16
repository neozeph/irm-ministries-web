export const categories = [
  "Kalalakihan",
  "Kababaihan",
  "YMO",
  "YWAP",
  "Kidz",
] as const;
export type Category = (typeof categories)[number];
export const memberStatuses = [
  "active",
  "inactive",
  "archived",
  "visitor",
] as const;
export interface Member {
  id: string;
  name: string;
  category: Category;
  status: (typeof memberStatuses)[number];
  contactNumber?: string;
  address?: string;
  addedOn: string;
  updatedAt?: string;
}
