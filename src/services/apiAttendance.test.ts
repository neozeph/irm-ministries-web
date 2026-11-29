import { beforeEach, expect, it, vi } from "vitest";
import { getSupabase } from "./supabase";
import { supabaseAttendanceRepository as repository } from "./apiAttendance";
vi.mock("./supabase", () => {
  const client = { from: vi.fn(), rpc: vi.fn() };
  return { getSupabase: () => client };
});
const service = {
  id: "11111111-1111-4111-8111-111111111111",
  service_date: "2026-11-11",
  service_time: "08:00:00",
  created_at: "now",
};
const record = {
  id: "record",
  service_id: service.id,
  member_id: "member",
  is_present: true,
  created_at: "created",
  updated_at: "updated",
};
function chain() {
  const query = {
    select: vi.fn(),
    eq: vi.fn(),
    insert: vi.fn(),
    upsert: vi.fn(),
    single: vi.fn(),
    maybeSingle: vi.fn(),
  };
  for (const key of ["select", "eq", "insert", "upsert"] as const)
    query[key].mockReturnValue(query);
  return query;
}
const services = chain(),
  attendance = chain();
beforeEach(() => {
  vi.mocked(getSupabase().rpc).mockResolvedValue({
    data: [{ is_active: true }],
    error: null,
  } as never);
  vi.mocked(getSupabase().from).mockImplementation(
    (table) => (table === "services" ? services : attendance) as never,
  );
  services.single.mockResolvedValue({ data: service, error: null });
  services.maybeSingle.mockResolvedValue({ data: service, error: null });
  attendance.single.mockResolvedValue({ data: record, error: null });
});
it("maps a bounded service page with database presence and membership totals",async()=>{
 vi.mocked(getSupabase().rpc).mockResolvedValueOnce({data:{rows:[{...service,present_count:1}],total:12,page:2,memberTotal:4},error:null} as never);
 expect(await repository.page(2,10)).toEqual({rows:[{id:service.id,date:service.service_date,time:'08:00',createdAt:'now',presentCount:1}],total:12,page:2,memberTotal:4});
 expect(getSupabase().rpc).toHaveBeenCalledWith('list_service_page',{p_page:2,p_size:10});expect(getSupabase().from).not.toHaveBeenCalled();
});
it("validates calendar/time before requests and submits only date/time", async () => {
  await expect(
    repository.createService({ date: "2026-02-30", time: "25:00" }),
  ).rejects.toThrow();
  expect(getSupabase().from).not.toHaveBeenCalled();
  await repository.createService({ date: "2026-11-11", time: "08:00" });
  expect(services.insert).toHaveBeenCalledWith({
    service_date: "2026-11-11",
    service_time: "08:00",
  });
  services.single.mockResolvedValueOnce({
    error: { code: "23505" },
    data: null,
  });
  await expect(
    repository.createService({ date: "2026-11-11", time: "08:00" }),
  ).rejects.toThrow(/already exists/);
});
it("upserts the explicit boolean by unique service/member and returns confirmed values", async () => {
  attendance.single.mockResolvedValueOnce({
    data: { ...record, is_present: false },
    error: null,
  });
  const result = await repository.setPresent(service.id, "member", false);
  expect(result.isPresent).toBe(false);
  expect(attendance.upsert).toHaveBeenCalledWith(
    { service_id: service.id, member_id: "member", is_present: false },
    { onConflict: "service_id,member_id" },
  );
});
it("looks up exactly one service and rejects malformed identifiers before reading",async()=>{
 expect(await repository.getService('invalid')).toBeNull();expect(getSupabase().from).not.toHaveBeenCalled();
 expect(await repository.getService(service.id)).toMatchObject({id:service.id,date:service.service_date,time:'08:00'});
 expect(services.eq).toHaveBeenCalledWith('id',service.id);
});
it("fails closed for inactive approval and never replaces failed reads with defaults", async () => {
  vi.mocked(getSupabase().rpc).mockResolvedValueOnce({
    data: [{ is_active: false }],
    error: null,
  } as never);
  await expect(repository.createService({date:"2026-11-11",time:"08:00"})).rejects.toThrow(/access/);
  expect(getSupabase().from).not.toHaveBeenCalled();
  services.maybeSingle.mockResolvedValueOnce({
    data: null,
    error: { message: "private diagnostic" },
  });
  await expect(repository.getService(service.id)).rejects.toThrow(
    /could not be loaded/,
  );
  attendance.single.mockResolvedValueOnce({
    data: null,
    error: { message: "private diagnostic" },
  });
  await expect(
    repository.setPresent(service.id, "member", true),
  ).rejects.toThrow(/could not be saved/);
});
it("loads the requested period page with confirmed aggregate counts and no direct table reads",async()=>{
 vi.mocked(getSupabase().rpc).mockResolvedValueOnce({data:{rows:[{...service,present_count:2}],total:12,page:2,memberTotal:4},error:null} as never);
 const result=await repository.page(2,10,{from:"2026-11-01",to:"2026-11-30"});
 expect(result).toMatchObject({total:12,page:2,memberTotal:4,rows:[{id:service.id,date:service.service_date,time:"08:00",presentCount:2}]});
 expect(getSupabase().rpc).toHaveBeenCalledWith("list_service_period_page",{p_from:"2026-11-01",p_to:"2026-11-30",p_page:2,p_size:10});
 expect(getSupabase().from).not.toHaveBeenCalled();
});

it("deletes only through the guarded service RPC and requires confirmation", async () => {
  vi.mocked(getSupabase().rpc).mockResolvedValueOnce({ data: true, error: null } as never);
  await repository.deleteService(service.id);
  expect(getSupabase().rpc).toHaveBeenCalledWith("delete_service", { p_service_id: service.id });
  vi.mocked(getSupabase().rpc).mockResolvedValueOnce({ data: null, error: { message: "offline" } } as never);
  await expect(repository.deleteService(service.id)).rejects.toThrow(/could not be confirmed/);
});
