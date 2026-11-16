import {beforeEach,expect,it,vi} from "vitest";
import {loadReportSeries} from "./apiReportSeries";
vi.mock("./supabase",()=>({getSupabase:()=>client}));
vi.mock("./adminAccess",()=>({requireAdminAccess:vi.fn(async()=>{}),forgetAccessCheck:vi.fn()}));
vi.mock("../features/members/memberValidation",()=>({manilaToday:()=>"2026-11-12"}));
const build=()=>{const q={select:vi.fn(),eq:vi.fn(),gte:vi.fn(),lte:vi.fn(),order:vi.fn(),range:vi.fn()};for(const k of ["select","eq","gte","lte","order"] as const)q[k].mockReturnValue(q);return q;};
const giving=build(),attendance=build(),client={from:vi.fn((table:string)=>table==="giving_records"?giving:attendance)};
beforeEach(()=>{vi.clearAllMocks();giving.range.mockResolvedValue({data:[],error:null});attendance.range.mockResolvedValue({data:[],error:null});});
it("reads all pages with selected-month bounds and excludes future attendance",async()=>{
 giving.range.mockResolvedValueOnce({data:Array.from({length:500},()=>({giving_date:"2026-11-01",amount:1})),error:null}).mockResolvedValueOnce({data:[{giving_date:"2026-11-30",amount:25}],error:null});
 attendance.range.mockResolvedValue({data:Array.from({length:12},(_,i)=>({member_id:String(i),service_id:"s",members:{full_name:"Person "+i,category_code:"YWAP"},services:{service_date:"2026-11-08"}})),error:null});
 const result=await loadReportSeries("2026-11-01");
 expect(result.weeklyGiving.map(w=>w.value)).toEqual([500,0,0,0,0,25]);expect(result.topAttendees).toHaveLength(12);
 expect(giving.range).toHaveBeenNthCalledWith(2,500,999);expect(giving.gte).toHaveBeenCalledWith("giving_date","2026-11-01");expect(giving.lte).toHaveBeenCalledWith("giving_date","2026-11-30");
 expect(attendance.lte).toHaveBeenCalledWith("services.service_date","2026-11-12");expect(attendance.eq).toHaveBeenCalledWith("is_present",true);
});
it("does not replace read failures with fictional zero series",async()=>{
 giving.range.mockResolvedValue({data:null,error:{message:"Offline"}});await expect(loadReportSeries("2026-11-01")).rejects.toThrow("Weekly giving could not be loaded");
});
