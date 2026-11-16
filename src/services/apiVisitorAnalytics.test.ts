import { beforeEach, expect, it, vi } from "vitest";
import { loadMonthlyVisitors } from "./apiVisitorAnalytics";
import { getSupabase } from "./supabase";
import { requireAdminAccess } from "./adminAccess";
vi.mock("./supabase",()=>({getSupabase:()=>client}));
vi.mock("./adminAccess",()=>({requireAdminAccess:vi.fn(async()=>{}),forgetAccessCheck:vi.fn()}));
const chain={select:vi.fn(),eq:vi.fn(),gte:vi.fn(),lte:vi.fn(),order:vi.fn(),range:vi.fn()};
const client={from:vi.fn(()=>chain)};
const period={start:"2026-11-01",today:"2026-11-12"};
const row=(id:string)=>({id,added_on:"2026-11-08",status:"visitor"});
beforeEach(()=>{
 vi.clearAllMocks();
 vi.mocked(requireAdminAccess).mockResolvedValue(undefined);
 for(const m of ["select","eq","gte","lte","order"] as const)chain[m].mockReturnValue(chain);
 chain.range.mockResolvedValue({data:[],error:null});
});
it("counts member-form visitor registrations in the inclusive date period",async()=>{
 chain.range.mockResolvedValue({data:[row("a"),row("a"),row("b")],error:null});
 expect(await loadMonthlyVisitors(period)).toBe(2);
 expect(getSupabase().from).toHaveBeenCalledWith("members");
 expect(chain.eq).toHaveBeenCalledWith("status","visitor");
 expect(chain.gte).toHaveBeenCalledWith("added_on",period.start);
 expect(chain.lte).toHaveBeenCalledWith("added_on",period.today);
});
it("deduplicates across pages beyond the API row cap",async()=>{
 chain.range.mockResolvedValueOnce({data:Array.from({length:500},()=>row("a")),error:null})
 .mockResolvedValueOnce({data:[row("a"),row("b")],error:null});
 expect(await loadMonthlyVisitors(period)).toBe(2);
 expect(chain.range).toHaveBeenNthCalledWith(2,500,999);
});
it("uses zero only for a successful empty result",async()=>{
 expect(await loadMonthlyVisitors(period)).toBe(0);
 chain.range.mockResolvedValue({data:null,error:{message:"Network failure"}});
 await expect(loadMonthlyVisitors(period)).rejects.toThrow("Monthly visitors could not be loaded");
});
it("requires administrator access before requesting rows",async()=>{
 vi.mocked(requireAdminAccess).mockRejectedValueOnce(new Error("Denied"));
 await expect(loadMonthlyVisitors(period)).rejects.toThrow("Denied");
 expect(client.from).not.toHaveBeenCalled();
});
