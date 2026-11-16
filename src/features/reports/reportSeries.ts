import type {Category} from "../members/types";
import type {RankedMember,SeriesValue} from "./analyticsTypes";
export interface GivingSeriesRow {giving_date:string;amount:string|number}
export interface AttendeeRow {member_id:string;service_id:string;members:{full_name:string;category_code:string}}
export function weeklyGiving(month:string,records:GivingSeriesRow[]):SeriesValue[]{
 const start=new Date(month+"T00:00:00Z"),last=new Date(start);last.setUTCMonth(last.getUTCMonth()+1);last.setUTCDate(0);
 const monthLabel=new Intl.DateTimeFormat("en-PH",{month:"short",year:"numeric",timeZone:"UTC"}).format(start);
 const result:SeriesValue[]=[];
 for(let day=1;day<=last.getUTCDate();){
  const from=new Date(start);from.setUTCDate(day);
  const end=Math.min(last.getUTCDate(),day+(7-from.getUTCDay())%7);
  const low=month.slice(0,7)+"-"+String(day).padStart(2,"0"),high=month.slice(0,7)+"-"+String(end).padStart(2,"0");
  const minor=records.filter(r=>r.giving_date>=low&&r.giving_date<=high).reduce((n,r)=>n+Math.round(Number(r.amount)*100),0);
  result.push({label:`${day}${end===day?"":"\u2013"+end} ${monthLabel}`,value:minor/100});day=end+1;
 }
 return result;
}
export function rankAttendees(rows:AttendeeRow[]):RankedMember[]{
 const members=new Map<string,{row:AttendeeRow;services:Set<string>}>();
 for(const row of rows){const entry=members.get(row.member_id)??{row,services:new Set<string>()};entry.services.add(row.service_id);members.set(row.member_id,entry);}
 return [...members.values()].map(({row,services})=>({id:row.member_id,name:row.members.full_name,group:row.members.category_code as Category,count:services.size}))
  .sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
}
