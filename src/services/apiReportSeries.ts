import { getSupabase } from "./supabase";
import { requireAdminAccess } from "./adminAccess";
import { manilaToday } from "../features/members/memberValidation";
import { weeklyGiving, rankAttendees, type GivingSeriesRow, type AttendeeRow } from "../features/reports/reportSeries";

export async function loadReportSeries(month: string) {
  await requireAdminAccess();
  const last = new Date(month + "T00:00:00Z");
  last.setUTCMonth(last.getUTCMonth() + 1); last.setUTCDate(0);
  const to = last.toISOString().slice(0, 10), today = manilaToday(), attendanceEnd = to < today ? to : today;
  const client = getSupabase();
  async function readGiving() {
    const rows: GivingSeriesRow[] = [];
    for (let offset = 0; ; offset += 500) {
      const r = await client.from("giving_records").select("id,giving_date,amount")
        .gte("giving_date", month).lte("giving_date", to).order("id").range(offset, offset + 499);
      if (r.error || !r.data) throw new Error("Weekly giving could not be loaded.");
      rows.push(...r.data); if (r.data.length < 500) return rows;
    }
  }
  async function readAttendance() {
    const rows: AttendeeRow[] = [];
    if (attendanceEnd < month) return rows;
    for (let offset = 0; ; offset += 500) {
      const r = await client.from("service_attendance").select("id,service_id,member_id,members!inner(full_name,category_code),services!inner(service_date)")
        .eq("is_present", true).gte("services.service_date", month).lte("services.service_date", attendanceEnd)
        .order("id").range(offset, offset + 499);
      if (r.error || !r.data) throw new Error("Faithful attendees could not be loaded.");
      rows.push(...r.data); if (r.data.length < 500) return rows;
    }
  }
  // Independent reads overlap; each dataset still paginates sequentially and authorization remains first.
  const [giving, attendance] = await Promise.all([readGiving(), readAttendance()]);
  return { weeklyGiving: weeklyGiving(month, giving), topAttendees: rankAttendees(attendance) };
}
