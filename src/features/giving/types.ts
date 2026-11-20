export const givingTypes = [
  "Tithe",
  "Offering",
  "Love Gift",
  "Pledge",
] as const;
// Historical fictional adapter contracts; not used by the connected route.
export interface GivingFund {
  id: string;
  name: string;
}
export interface GivingTransaction {
  id: string;
  date: string;
  fundId: string;
  memberId: string | null;
  amountMinor: number;
  currency: "PHP";
  status: "posted" | "draft";
}
export type GivingType = (typeof givingTypes)[number];
const saveMessages = {
  conflict: "This receipt changed or is no longer available. Your draft is retained. Copy any changes you need before closing this draft and refreshing records.",
  denied: "Your administrator access could not be verified. Your draft is retained. Sign in again before saving.",
  invalid: "Invalid giving details. Check the fields before saving; your draft is retained.",
  unconfirmed: "Save could not be confirmed. Refresh records before retrying; your draft has been retained.",
};
export class GivingSaveError extends Error {
  constructor(readonly reason: keyof typeof saveMessages) {
    super(saveMessages[reason]);
    this.name = "GivingSaveError";
  }
}
export const givingMethods = [
  "Cash",
  "GCash",
  "Bank Transfer",
  "Check",
] as const;
export interface GivingDraft {
  method?: (typeof givingMethods)[number] | "";
  date: string;
  serviceId: string;
  memberId: string;
  type: GivingType;
  amount: string;
}
export interface GivingRecord extends GivingDraft {
  id: string;
  updatedAt: string;
  giverName: string;
}
export interface GivingFilters {
  search: string;
  from: string;
  to: string;
  page: number;
  size: number;
}
export interface GivingPageData {
  rows: GivingRecord[];
  total: number;
  page: number;
  summary: { total: number; tithe: number; offering: number; loveGift: number };
}
export interface GivingOption {
  id: string;
  label: string;
  date?: string;
}
export interface GivingRepository {
  list: (filters: GivingFilters) => Promise<GivingPageData>;
  save: (draft: GivingDraft, id: string, revision?: string) => Promise<void>;
  remove: (id: string, revision: string) => Promise<void>;
  options: (
    kind: "member" | "service",
    search: string,
  ) => Promise<GivingOption[]>;
}
export function amountMinor(amount: string) {
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(amount)) return null;
  const [whole, fraction = ""] = amount.split(".");
  const result = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return result > 0 && result < 1e12 ? result : null;
}
export function validDate(date: string) {
  const parsed = new Date(date + "T00:00:00Z");
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
  );
}
export function validateGiving(draft: GivingDraft) {
  const errors: Partial<Record<keyof GivingDraft, string>> = {};
  if (!validDate(draft.date)) errors.date = "Choose a valid receipt date.";
  if (!givingTypes.includes(draft.type)) errors.type = "Choose a giving type.";
  if (!givingMethods.includes(draft.method as (typeof givingMethods)[number]))
    errors.method = "Choose a giving method.";
  if (amountMinor(draft.amount) === null)
    errors.amount =
      "Enter an amount greater than zero with up to two decimal places (maximum ₱9,999,999,999.99).";
  return errors;
}
