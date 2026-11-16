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
    order: vi.fn(),
    eq: vi.fn(),
    range: vi.fn(),
    insert: vi.fn(),
    upsert: vi.fn(),
    single: vi.fn(),
    maybeSingle: vi.fn(),
  };
  for (const key of ["select", "order", "eq", "insert", "upsert"] as const)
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
  services.range.mockResolvedValue({ data: [service], error: null });
  services.single.mockResolvedValue({ data: service, error: null });
  services.maybeSingle.mockResolvedValue({ data: service, error: null });
  attendance.range.mockResolvedValue({ data: [record], error: null });
  attendance.single.mockResolvedValue({ data: record, error: null });
});
it("maps services and counts only present records using explicit scoped reads", async () => {
  const result = await repository.listServices();
  expect(result[0]).toEqual({
    id: service.id,
    date: service.service_date,
    time: "08:00",
    createdAt: "now",
    presentCount: 1,
  });
  expect(attendance.eq).toHaveBeenCalledWith("is_present", true);
  expect(services.order).toHaveBeenCalledWith("service_date", {
    ascending: false,
  });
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
it("reads every page and scopes attendance to exactly one service", async () => {
  attendance.range
    .mockResolvedValueOnce({
      data: Array.from({ length: 500 }, (_, index) => ({
        ...record,
        id: "record" + index,
      })),
      error: null,
    })
    .mockResolvedValueOnce({ data: [record], error: null });
  expect(await repository.listAttendance(service.id)).toHaveLength(501);
  expect(attendance.eq).toHaveBeenCalledWith("service_id", service.id);
  expect(attendance.range).toHaveBeenLastCalledWith(500, 999);
});
it("fails closed for inactive approval and never replaces failed reads with defaults", async () => {
  vi.mocked(getSupabase().rpc).mockResolvedValueOnce({
    data: [{ is_active: false }],
    error: null,
  } as never);
  await expect(repository.listServices()).rejects.toThrow(/access/);
  expect(getSupabase().from).not.toHaveBeenCalled();
  attendance.range.mockResolvedValueOnce({
    data: null,
    error: { message: "private diagnostic" },
  });
  await expect(repository.listAttendance(service.id)).rejects.toThrow(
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
it("filters services before paging and counts only their present attendance",async()=>{
 const ranged={select:vi.fn(),gte:vi.fn(),lte:vi.fn(),order:vi.fn(),range:vi.fn()};
 for(const key of ["select","gte","lte","order"] as const)ranged[key].mockReturnValue(ranged);
 ranged.range.mockResolvedValue({data:[service],count:12,error:null});
 const tally={select:vi.fn(),in:vi.fn(),eq:vi.fn(),order:vi.fn(),range:vi.fn()};
 for(const key of ["select","in","eq","order"] as const)tally[key].mockReturnValue(tally);
 tally.range.mockResolvedValue({data:[{id:"r1",service_id:service.id},{id:"r2",service_id:service.id}],error:null});
 const directory={select:vi.fn(async()=>({count:4,error:null}))};
 vi.mocked(getSupabase().from).mockImplementation(table=>(table==="services"?ranged:table==="members"?directory:tally) as never);
 const result=await repository.page!(2,10,{from:"2026-11-01",to:"2026-11-30"});
 expect(result).toMatchObject({total:12,page:2,memberTotal:4,rows:[{presentCount:2}]});
 expect(ranged.gte).toHaveBeenCalledWith("service_date","2026-11-01");
 expect(ranged.lte).toHaveBeenCalledWith("service_date","2026-11-30");
 expect(ranged.range).toHaveBeenCalledWith(10,19);
 expect(tally.in).toHaveBeenCalledWith("service_id",[service.id]);
 expect(tally.eq).toHaveBeenCalledWith("is_present",true);
});
