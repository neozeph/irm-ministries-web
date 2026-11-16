import {
  categories,
  memberStatuses,
  type Category,
  type Member,
} from "./types";
import { validMobile } from "../../utils/mobileNumber";
export interface MemberDraft {
  name: string;
  category: string;
  addedOn: string;
  contactNumber?: string;
  address?: string;
  status?: Member["status"];
}
export type MemberErrors = Partial<Record<keyof MemberDraft, string>>;
export function manilaToday() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const part = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? "";
  return part("year") + "-" + part("month") + "-" + part("day");
}
export function normalizeName(name: string) {
  return name.trim().replace(/\s+/g, " ");
}
export function validateMember(draft: MemberDraft): MemberErrors {
  const errors: MemberErrors = {};
  const name = normalizeName(draft.name);
  if (name.length < 2 || name.length > 100)
    errors.name = "Enter a name between 2 and 100 characters.";
  if (!categories.some((category) => category === draft.category))
    errors.category = "Choose an approved group.";
  if (draft.contactNumber && !validMobile(draft.contactNumber))
    errors.contactNumber =
      "Enter an 11-digit Philippine mobile number beginning with 09 (09XX-XXX-XXXX).";
  if (draft.address && draft.address.length > 500)
    errors.address = "Use an address of up to 500 characters.";
  if (draft.status && !memberStatuses.includes(draft.status))
    errors.status = "Choose a valid status.";
  const parsed = new Date(draft.addedOn + "T00:00:00Z");
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(draft.addedOn) ||
    !Number.isFinite(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== draft.addedOn ||
    draft.addedOn > manilaToday()
  )
    errors.addedOn = "Choose a valid date no later than today.";
  return errors;
}
export function approvedCategory(value: string): Category {
  const category = categories.find((c) => c === value);
  if (!category) throw new Error("Invalid category");
  return category;
}
