// Isolated local QA page. Fictional records; no production API calls.
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { AppProviders } from "../../app/AppProviders";
import { ChurchDashboard } from "../../features/dashboard/ChurchDashboard";
import type { ChurchDashboard as DashboardData, AnalyticsRepository } from "../../features/reports/analyticsTypes";
import "../../styles.css";
import "../../styles/admin.css";
const empty = new URLSearchParams(location.search).has("empty");
const data: DashboardData = {
 date:"2026-11-12",church:{id:true,church_name:"Local visual test - fictional records",pastor:"",address:"",updated_at:"test"},
 members:10,activeMembers:7,monthlyVisitors:empty?0:3,weekAttendance:empty?null:17,
 latestSunday:empty?null:{id:"s7",date:"2026-11-08",time:"08:00",count:17,records:20},attendanceChange:empty?null:2,
 monthGiving:empty?0:12345.67,lastMonthGiving:empty?0:9000,
 attendanceTrend:empty?[]:Array.from({length:8},(_,i)=>({id:`s${i}`,date:`2026-11-${String(8-i).padStart(2,"0")}`,time:"08:00",count:[17,15,0,9,12,7,15,10][i],records:20})),
 givingTrend:["Jun","Jul","Aug","Sep","Oct","Nov"].map((month,i)=>({label:month+" 2026",value:empty?0:[5000,7000,0,12000,9000,12345.67][i]})),
 recentMembers:empty?[]:Array.from({length:10},(_,i)=>({id:`member${i}`,name:i===2?"Fictional Person With A Very Long Compound Name":`Test Member ${i+1}`,group:"YWAP",status:i%3===0?"visitor":"active",date:"2026-11-12"})),
};
const repository: AnalyticsRepository = {dashboard:async()=>data,report:async()=>{throw new Error("Not used by visual fixture");}};
createRoot(document.getElementById("root")!).render(<AppProviders><MemoryRouter><div className="admin-shell" style={{display:"block",height:"auto",overflow:"visible"}}><main className="admin-content" style={{margin:0,padding:24}}><ChurchDashboard repository={repository}/></main></div></MemoryRouter></AppProviders>);
