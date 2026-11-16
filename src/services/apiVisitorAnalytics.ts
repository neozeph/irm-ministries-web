import { getSupabase } from "./supabase";
import { requireAdminAccess } from "./adminAccess";
import { countMonthlyVisitors, type VisitorMemberRow, type VisitorPeriod } from "../features/dashboard/data/monthlyVisitors";

export async function loadMonthlyVisitors(period: VisitorPeriod): Promise<number> {
  await requireAdminAccess();
  const rows: VisitorMemberRow[] = [];
  // Read all visitor registrations, including directories beyond the API row cap.
  for (let offset = 0; ; offset += 500) {
    const result = await getSupabase().from("members")
      .select("id,status,added_on")
      .eq("status", "visitor")
      .gte("added_on", period.start).lte("added_on", period.today)
      .order("id").range(offset, offset + 499);
    if (result.error || !result.data) throw new Error("Monthly visitors could not be loaded.");
    rows.push(...result.data);
    if (result.data.length < 500) break;
  }
  return countMonthlyVisitors(rows, period);
}
