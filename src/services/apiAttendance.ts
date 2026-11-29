import { requireAdminAccess as requireAccess } from "./adminAccess";
import { getSupabase } from "./supabase";
import type { Database } from "../types/database.generated";
import {
  ServiceRequestError,
  validateService,
  type AttendanceRepository,
  type ChurchService,
  type ServiceAttendance,
  type ServiceRosterPage,
} from "../features/attendance/serviceTypes";
type ServiceRow = Database["public"]["Tables"]["services"]["Row"];
type AttendanceRow = Database["public"]["Tables"]["service_attendance"]["Row"];
const serviceColumns = "id,service_date,service_time,created_at";
const recordColumns =
  "id,service_id,member_id,is_present,updated_at,created_at";
const mapService = (row: ServiceRow): ChurchService => ({
  id: row.id,
  date: row.service_date,
  time: row.service_time.slice(0, 5),
  createdAt: row.created_at,
  presentCount: 0,
});
const mapRecord = (row: AttendanceRow): ServiceAttendance => ({
  id: row.id,
  serviceId: row.service_id,
  memberId: row.member_id,
  isPresent: row.is_present,
  updatedAt: row.updated_at,
});

export const supabaseAttendanceRepository: AttendanceRepository = {
  async rosterPage(serviceId, filters) {
    const result = await getSupabase().rpc("list_service_roster", {
      p_service_id: serviceId,
      p_search: filters.search,
      p_group: filters.group,
      p_page: filters.page,
      p_size: filters.size,
    });
    if (result.error || !result.data)
      throw new Error("Attendance could not be loaded. Check your connection and administrator access.");
    return result.data as unknown as ServiceRosterPage;
  },
  async page(page, size, range) {
    const result = range
      ? await getSupabase().rpc("list_service_period_page", {
          p_from: range.from, p_to: range.to, p_page: page, p_size: size,
        })
      : await getSupabase().rpc("list_service_page", { p_page: page, p_size: size });
    if (result.error || !result.data)
      throw new Error("Services could not be loaded.");
    const data = result.data as unknown as {
      rows: (ServiceRow & { present_count: number })[];
      total: number;
      page: number;
      memberTotal: number;
    };
    return {
      ...data,
      rows: data.rows.map((row) => ({
        ...mapService(row),
        presentCount: row.present_count,
      })),
    };
  },
  async getService(id) {
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        id,
      )
    )
      return null;
    await requireAccess();
    const { data, error } = await getSupabase()
      .from("services")
      .select(serviceColumns)
      .eq("id", id)
      .maybeSingle();
    if (error)
      throw new Error(
        "Service could not be loaded. Check your access and try again.",
      );
    return data ? mapService(data) : null;
  },
  async createService(draft) {
    if (Object.keys(validateService(draft)).length)
      throw new Error("Choose a valid service date and time.");
    await requireAccess();
    const { data, error } = await getSupabase()
      .from("services")
      .insert({ service_date: draft.date, service_time: draft.time })
      .select(serviceColumns)
      .single();
    if (error?.code === "23505")
      throw new ServiceRequestError(
        "A service with this date and time already exists. Refresh the services list.",
      );
    if (error || !data)
      throw new Error(
        "Service creation could not be confirmed. Refresh before trying again.",
      );
    return mapService(data);
  },
  async deleteService(id) {
    const { data, error } = await getSupabase().rpc("delete_service", { p_service_id: id });
    if (error?.message?.startsWith("This service has giving records."))
      throw new Error("This service has giving records. Reassign or remove them before deleting the service.");
    if (error || data !== true)
      throw new Error("Deletion could not be confirmed. Refresh the services list before trying again.");
  },
  async setPresent(serviceId, memberId, isPresent) {
    if (typeof isPresent !== "boolean")
      throw new Error("Choose a valid attendance value.");
    await requireAccess();
    const { data, error } = await getSupabase()
      .from("service_attendance")
      .upsert(
        { service_id: serviceId, member_id: memberId, is_present: isPresent },
        { onConflict: "service_id,member_id" },
      )
      .select(recordColumns)
      .single();
    if (error || !data)
      throw new Error(
        "Attendance could not be saved. Refresh to check the saved value, then try again.",
      );
    return mapRecord(data);
  },
};
