import { expect, it, vi, beforeEach } from "vitest";
import { supabaseGivingRepository as repo } from "./apiGiving";
const rpc = vi.fn();
vi.mock("./supabase", () => ({ getSupabase: () => ({ rpc }) }));
beforeEach(() => { rpc.mockReset(); });
it.each([
  ["PT409","conflict"], ["42501","denied"], ["PGRST301","denied"],
  ["22023","invalid"], ["P0001","unconfirmed"], ["23505","unconfirmed"], [42501,"unconfirmed"], [null,"unconfirmed"],
])("maps only the allowlisted save code %s to %s",async(code,reason)=>{
 rpc.mockResolvedValue({data:null,error:{code,message:"Receipt changed; private raw database details",details:"private detail",hint:"private hint"}});
 const draft={date:"2026-11-16",serviceId:"",memberId:"",type:"Offering" as const,method:"Cash" as const,amount:"130.00"};
 await expect(repo.save(draft,"id","old revision")).rejects.toMatchObject({reason});
 expect(rpc).toHaveBeenCalledTimes(1);
 await expect(repo.save(draft,"id","old revision")).rejects.not.toThrow(/private/);
});
it("sanitizes an uncertain thrown transport failure without retrying",async()=>{
 rpc.mockRejectedValue(new TypeError("private transport detail"));
 await expect(repo.save({date:"2026-11-16",serviceId:"",memberId:"",type:"Offering",method:"Cash",amount:"130.00"},"id")).rejects.toMatchObject({reason:"unconfirmed"});
 expect(rpc).toHaveBeenCalledTimes(1);
});
it("requests bounded server pages and maps exact peso summaries to centavos", async () => {
  rpc.mockResolvedValue({
    data: {
      rows: [
        {
          id: "r",
          giving_date: "2026-11-11",
          service_id: null,
          member_id: null,
          giving_type: "Tithe",
          giving_method: "Cash",
          amount: 12.34,
          updated_at: "rev",
          giver_name: "Anonymous",
        },
      ],
      page: 2,
      total: 20,
      summary: { total: 12.34, tithe: 12.34, offering: 0, loveGift: 0 },
    },
    error: null,
  });
  const data = await repo.list({
    search: "Anonymous",
    from: "2026-11-01",
    to: "2026-11-30",
    page: 2,
    size: 10,
  });
  expect(rpc).toHaveBeenCalledWith(
    "list_giving",
    expect.objectContaining({ p_page: 2, p_size: 10, p_search: "Anonymous" }),
  );
  expect(data.summary.total).toBe(1234);
  expect(data.rows[0]).toMatchObject({
    amount: "12.34",
    memberId: "",
    giverName: "Anonymous",
    method: "Cash",
  });
});
it("validates before writing and sends optional references, revision and stable create ID", async () => {
  const draft = {
    date: "2026-11-11",
    serviceId: "",
    memberId: "",
    type: "Tithe" as const,
    method: "Cash" as const,
    amount: "100.01",
  };
  await expect(repo.save({ ...draft, amount: "-1" }, "id")).rejects.toThrow(
    /Invalid/,
  );
  expect(rpc).not.toHaveBeenCalled();
  rpc.mockResolvedValue({ error: null });
  await repo.save(draft, "id");
  expect(rpc).toHaveBeenCalledWith(
    "save_giving_v2",
    expect.objectContaining({
      p_id: "id",
      p_amount: 100.01,
      p_giving_method: "Cash",
      p_service_id: undefined,
      p_member_id: undefined,
    }),
  );
  await repo.remove("id", "revision");
  expect(rpc).toHaveBeenLastCalledWith("delete_giving", {
    p_id: "id",
    p_expected_updated_at: "revision",
  });
});
it("never returns fictional success when the backend denies access", async () => {
  rpc.mockResolvedValue({
    error: { message: "secret database details" },
    data: null,
  });
  await expect(
    repo.list({ search: "", from: "", to: "", page: 1, size: 10 }),
  ).rejects.toThrow(/could not be confirmed/);
  await expect(repo.options("member", "")).rejects.not.toThrow(/secret/);
});
