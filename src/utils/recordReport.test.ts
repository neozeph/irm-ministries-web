import {expect,it} from "vitest";
import {recordReport} from "./recordReport";
it("splits each service into two-column present and absent name tables",()=>{
 const rows=[['Ana','YWAP','Present','2026-12-01','08:00'],['Ben','YMO','Present','2026-12-01','08:00'],['Cam','Kidz','Absent','2026-12-01','08:00'],['Dan','YWAP','Present','2026-12-08','08:00']];
 const result=recordReport('attendance',{headers:['Member','Group','Status','Service Date','Service Time'],rows});
 expect(result.tables).toHaveLength(4);
 expect(result.tables?.[0]).toMatchObject({title:'2026-12-01 · 08:00 — Present (2)',headers:['Name','Name'],rows:[['Ana','Ben']]});
 expect(result.tables?.[1].rows).toEqual([['Cam','']]);
 expect(result.tables?.[3].rows).toEqual([]);
 expect(result.charts?.[0].data).toEqual([{label:'Present',value:3},{label:'Absent',value:1}]);
});
it("sums money in cents and uses only exported filtered rows",()=>{
 const result=recordReport('giving',{headers:['Date','Giver','Type','Method','Amount (PHP)'],rows:[['2026-12-01','Ana','Tithe','Cash',0.1],['2026-12-01','Ben','Tithe','Cash',0.2]]});
 expect(result.charts?.find(c=>c.title==='Giving by Type')?.data).toEqual([{label:'Tithe',value:0.3}]);
});
it("counts member groups and statuses and includes empty attendance sections",()=>{
 expect(recordReport('members',{headers:['Name','Group','Contact Number','Address','Status','Date Added'],rows:[['Ana','YWAP','','','active','2026-12-01']]}).charts?.[0].data).toEqual([{label:'YWAP',value:1}]);
 expect(recordReport('attendance',{headers:[],rows:[]}).tables?.map(t=>t.title)).toEqual(['Present (0)','Absent (0)']);
});
