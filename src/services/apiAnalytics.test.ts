import { expect, it, vi } from "vitest";
import { analyticsRepository } from "./apiAnalytics";
import { loadMonthlyVisitors } from "./apiVisitorAnalytics";
const rpc=vi.hoisted(()=>vi.fn());
vi.mock("./supabase",()=>({getSupabase:()=>({rpc})}));
vi.mock("./apiVisitorAnalytics",()=>({loadMonthlyVisitors:vi.fn()}));
it("enriches the existing RPC without replacing its six-month giving contract",async()=>{
 const givingTrend=Array.from({length:6},(_,i)=>({label:String(i),value:0}));
 rpc.mockResolvedValue({data:{date:"2027-01-01",latestSunday:null,givingTrend,members:7},error:null});
 vi.mocked(loadMonthlyVisitors).mockResolvedValue(2);
 const result=await analyticsRepository.dashboard();
 expect(rpc).toHaveBeenCalledWith("church_dashboard");
 expect(loadMonthlyVisitors).toHaveBeenCalledWith({start:"2027-01-01",today:"2027-01-01"});
 expect(result).toMatchObject({monthlyVisitors:2,members:7,givingTrend});
});
it("does not turn a visitor query failure into zero",async()=>{
 rpc.mockResolvedValue({data:{date:"2026-11-12",latestSunday:null},error:null});
 vi.mocked(loadMonthlyVisitors).mockRejectedValue(new Error("Visitors unavailable"));
 await expect(analyticsRepository.dashboard()).rejects.toThrow("Visitors unavailable");
});
