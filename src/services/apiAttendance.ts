import { requireAdminAccess as requireAccess } from "./adminAccess";
import { getSupabase } from "./supabase";
import type { Database } from "../types/database.generated";
import {
  ServiceRequestError,
  validateService,
  type AttendanceRepository,
  type ChurchService,
  type ServiceAttendance,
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

async function allRows<T>(
  fetchPage: (
    offset: number,
  ) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (let offset = 0; ; offset += 500) {
    const result = await fetchPage(offset);
    if (result.error)
      throw new Error(
        "Attendance data could not be loaded. Check your connection and administrator access.",
      );
    rows.push(...(result.data ?? []));
    if ((result.data?.length ?? 0) < 500) return rows;
  }
}
export const supabaseAttendanceRepository: AttendanceRepository = {
  async page(page, size, range) {
    if (range) {
      await requireAccess();
      if (!Number.isInteger(page) || page < 1 || !Number.isInteger(size) || size < 1 || size > 100)
        throw new Error("Invalid service page.");
      const result = await getSupabase().from("services").select(serviceColumns, {count:"exact"})
        .gte("service_date", range.from).lte("service_date", range.to)
        .order("service_date", {ascending:false}).order("service_time", {ascending:false}).order("id")
        .range((page - 1) * size, page * size - 1);
      if (result.error || !result.data || result.count === null) throw new Error("Services could not be loaded.");
      const memberCount = await getSupabase().from("members").select("id", {count:"exact",head:true});
      if (memberCount.error || memberCount.count === null) throw new Error("Member total could not be loaded.");
      const ids = result.data.map(row => row.id);
      const records = ids.length ? await allRows(offset => getSupabase().from("service_attendance")
        .select("id,service_id").in("service_id",ids).eq("is_present",true).order("id").range(offset,offset+499)) : [];
      const counts = new Map<string,number>();
      for (const record of records) counts.set(record.service_id,(counts.get(record.service_id) ?? 0) + 1);
      return {rows:result.data.map(row => ({...mapService(row),presentCount:counts.get(row.id) ?? 0})),
        total:result.count,page,memberTotal:memberCount.count};
    }
    const result = await getSupabase().rpc("list_service_page", {
      p_page: page,
      p_size: size,
    });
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
  async listServices() {
    await requireAccess();
    const services = await allRows((offset) =>
      getSupabase()
        .from("services")
        .select(serviceColumns)
        .order("service_date", { ascending: false })
        .order("service_time", { ascending: false })
        .order("id")
        .range(offset, offset + 499),
    );
    const records = await allRows((offset) =>
      getSupabase()
        .from("service_attendance")
        .select("id,service_id")
        .eq("is_present", true)
        .order("id")
        .range(offset, offset + 499),
    );
    const counts = new Map<string, number>();
    for (const row of records)
      counts.set(row.service_id, (counts.get(row.service_id) ?? 0) + 1);
    return services.map((row) => ({
      ...mapService(row),
      presentCount: counts.get(row.id) ?? 0,
    }));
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
  async listAttendance(serviceId) {
    await requireAccess();
    return (
      await allRows((offset) =>
        getSupabase()
          .from("service_attendance")
          .select(recordColumns)
          .eq("service_id", serviceId)
          .order("member_id")
          .order("id")
          .range(offset, offset + 499),
      )
    ).map(mapRecord);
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
