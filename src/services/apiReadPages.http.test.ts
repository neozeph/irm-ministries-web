// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
const requests: { url: string; body: unknown }[] = [];
let response: unknown, status = 200;
beforeEach(() => {
  vi.resetModules(); requests.length = 0; status = 200;
  vi.stubEnv("VITE_SUPABASE_URL", "http://127.0.0.1:54329");
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "fictional-public-key");
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input);
    requests.push({ url, body: JSON.parse(String(init?.body ?? "{}")) });
    return new Response(JSON.stringify(response), { status, headers: { "Content-Type": "application/json" } });
  });
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
it("002 sends one scoped roster request with filters and keeps global totals", async () => {
  response = { members: [{ id: "test-member", name: "Test Ana", category: "YWAP" }], records: [], total: 1, memberTotal: 5000, presentTotal: 1000, page: 1 };
  const { supabaseAttendanceRepository } = await import("./apiAttendance");
  const result = await supabaseAttendanceRepository.rosterPage("test-service", { search: "Ana", group: "YWAP", page: 3, size: 20 });
  expect(result).toEqual(response);
  expect(requests).toEqual([{ url: "http://127.0.0.1:54329/rest/v1/rpc/list_service_roster", body: { p_service_id: "test-service", p_search: "Ana", p_group: "YWAP", p_page: 3, p_size: 20 } }]);
});
it("003 asks once for a bounded report and preserves database decimal totals and page metadata", async () => {
  response = { month: "2020-11-01", totalGiving: 150.3, weeklyGiving: [{ label: "2–8 Nov 2020", value: 0.3 }], topAttendees: [], attendeeTotal: 1000, attendeePage: 2 };
  const { analyticsRepository } = await import("./apiAnalytics");
  expect(await analyticsRepository.report("2020-11-01", 2)).toEqual(response);
  expect(requests).toEqual([{ url: "http://127.0.0.1:54329/rest/v1/rpc/church_report_page", body: { p_month: "2020-11-01", p_page: 2, p_size: 10 } }]);
});
it("002/003 preserve failed or denied reads as errors, without fictional zero results", async () => {
  response = { message: "private diagnostic" }; status = 403;
  const { analyticsRepository } = await import("./apiAnalytics");
  const { supabaseAttendanceRepository } = await import("./apiAttendance");
  await expect(analyticsRepository.report("2020-11-01")).rejects.toThrow("Report could not be loaded.");
  await expect(supabaseAttendanceRepository.rosterPage("test-service", { search: "", group: "", page: 1, size: 20 })).rejects.toThrow("Attendance could not be loaded.");
});

it("006 loads a filtered service page in one request without downloading attendance",async()=>{
  response={rows:[{id:'fictional-service',service_date:'2020-11-08',service_time:'08:00:00',created_at:'2020-11-08T00:00:00Z',present_count:1200}],total:12,page:2,memberTotal:5000};
  const {supabaseAttendanceRepository}=await import('./apiAttendance');
  const result=await supabaseAttendanceRepository.page(2,10,{from:'2020-11-01',to:'2020-11-30'});
  expect(result).toMatchObject({total:12,page:2,memberTotal:5000,rows:[{time:'08:00',presentCount:1200}]});
  expect(requests).toEqual([{url:'http://127.0.0.1:54329/rest/v1/rpc/list_service_period_page',body:{p_from:'2020-11-01',p_to:'2020-11-30',p_page:2,p_size:10}}]);
});
it("006 propagates a denied filtered read without fabricated totals or fallback downloads",async()=>{
  response={message:'private diagnostic'};status=403;
  const {supabaseAttendanceRepository}=await import('./apiAttendance');
  await expect(supabaseAttendanceRepository.page(1,10,{from:'2020-11-01',to:'2020-11-30'})).rejects.toThrow('Services could not be loaded.');
  expect(requests).toHaveLength(1);expect(requests[0].url).toContain('/rpc/list_service_period_page');
});

it('007 dashboard uses one summary RPC without a separate member or approval request',async()=>{
 response={date:'2020-11-19',latestSunday:null,monthlyVisitors:1201,members:1204,givingTrend:Array.from({length:6},(_,i)=>({label:String(i),value:0}))};
 const {analyticsRepository}=await import('./apiAnalytics');
 expect(await analyticsRepository.dashboard()).toEqual(response);
 expect(requests).toEqual([{url:'http://127.0.0.1:54329/rest/v1/rpc/church_dashboard',body:{}}]);
});

it('008 loads five group summaries with one RPC and no member directory read',async()=>{
 response=['Kalalakihan','Kababaihan','YMO','YWAP','Kidz'].map(category=>({category,total:category==='YWAP'?5000:0,active:category==='YWAP'?3800:0,sample:category==='YWAP'?Array.from({length:4},(_,i)=>({id:'fictional-'+i,name:'Fictional Member '+i,category})):[]}));
 const {loadGroupSummary}=await import('./apiGroups');
 expect(await loadGroupSummary()).toEqual(response);
 expect(requests).toEqual([{url:'http://127.0.0.1:54329/rest/v1/rpc/member_group_summary',body:{}}]);
});
it('008 preserves failed group reads without substituting empty summaries',async()=>{
 response={message:'private diagnostic'};status=403;
 const {loadGroupSummary}=await import('./apiGroups');
 await expect(loadGroupSummary()).rejects.toThrow('Membership groups could not be loaded.');
 expect(requests).toHaveLength(1);
});

it.each([{value:[]},{value:[{category:'YWAP',total:0,active:0,sample:[]}]},{value:null}])('008 rejects incomplete summary contracts instead of displaying false zero counts: $value',async ({value})=>{
 response=value;const {loadGroupSummary}=await import('./apiGroups');
 await expect(loadGroupSummary()).rejects.toThrow('Membership groups could not be loaded.');
});
