import {expect,it,vi} from "vitest";
import {loadReportExport} from "./reportExport";
import type {AnalyticsRepository,ChurchReport} from "./analyticsTypes";
function repository(){
 const all=Array.from({length:21},(_,i)=>({id:String(i),name:'Member '+i,group:'YWAP',count:1}));
 return {dashboard:vi.fn(),report:vi.fn(async (_month,page=1)=>({topAttendees:all.slice((page-1)*10,page*10),attendeeTotal:21,attendeePage:page} as ChurchReport))} satisfies AnalyticsRepository;
}
it('exports every attendee page instead of only the on-screen ranking',async()=>{
 const repo=repository();const result=await loadReportExport(repo,'2026-12-01',()=>true);
 expect(result?.topAttendees).toHaveLength(21);expect(repo.report.mock.calls.map(c=>c[1])).toEqual([1,2,3]);
});
it('stops without another page when export permission is cleared',async()=>{
 const repo=repository();let active=true;const original=repo.report.getMockImplementation()!;
 repo.report.mockImplementation(async(...args)=>{const data=await original(...args);active=false;return data;});
 expect(await loadReportExport(repo,'2026-12-01',()=>active)).toBeUndefined();expect(repo.report).toHaveBeenCalledTimes(1);
});
it('rejects changed rankings instead of downloading a partial report',async()=>{
 const repo=repository();const original=repo.report.getMockImplementation()!;
 repo.report.mockImplementation(async(month,page)=>({...await original(month,page),attendeeTotal:page===1?21:22}));
 await expect(loadReportExport(repo,'2026-12-01',()=>true)).rejects.toThrow(/changed/);
});
