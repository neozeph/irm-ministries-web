import { getSupabase } from "./supabase";
import { requireAdminAccess } from "./adminAccess";
import type { VisitorPeriod } from "../features/dashboard/data/monthlyVisitors";

export async function loadMonthlyVisitors(period: VisitorPeriod): Promise<number> {
  await requireAdminAccess();
  // Count unique member rows on the server, under the same RLS and inclusive date filters.
  const result = await getSupabase().from("members")
    .select("id", { count: "exact", head: true })
    .eq("status", "visitor")
    .gte("added_on", period.start).lte("added_on", period.today);
  if (result.error || result.count === null || !Number.isSafeInteger(result.count) || result.count < 0)
    throw new Error("Monthly visitors could not be loaded.");
  return result.count;
}
