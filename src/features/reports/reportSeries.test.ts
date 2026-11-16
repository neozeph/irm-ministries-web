import {expect,it} from "vitest";
import {weeklyGiving,rankAttendees} from "./reportSeries";
it("uses Monday-Sunday weeks clipped to the month and fills zero weeks",()=>{
 const series=weeklyGiving("2026-11-01",[{giving_date:"2026-11-01",amount:"100"},{giving_date:"2026-11-02",amount:"0.10"},{giving_date:"2026-11-08",amount:"0.20"},{giving_date:"2026-11-30",amount:"50"},{giving_date:"2026-12-01",amount:999}]);
 expect(series.map(s=>s.value)).toEqual([100,.3,0,0,0,50]);
 expect(series[0].label).toBe("1 Nov 2026");
 expect(series[5].label).toBe("30 Nov 2026");
 expect(weeklyGiving("2028-02-01",[])).toHaveLength(5);
});
it("ranks all attendees, deduplicating service attendance and retaining more than ten",()=>{
 const rows=Array.from({length:15},(_,i)=>({member_id:String(i),service_id:"s",members:{full_name:"Person "+i,category_code:"YWAP"}}));
 const result=rankAttendees([...rows,rows[0]]);
 expect(result).toHaveLength(15);expect(result.every(r=>r.count===1)).toBe(true);
});
