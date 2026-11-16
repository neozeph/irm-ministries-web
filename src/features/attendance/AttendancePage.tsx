import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CalendarDays, ArrowUpRight, RotateCcw } from "lucide-react";
import { WorkspacePage } from "../../components/workspace/WorkspacePage";
import { Panel } from "../../ui/Panel";
import { QueryState } from "../../ui/QueryState";
import { DataTable } from "../../ui/DataTable";
import { EmptyState } from "../../ui/EmptyState";
import { Button } from "../../ui/Button";
import { SelectField } from "../../ui/SelectField";
import { TextField } from "../../ui/TextField";
import { Pagination } from "../../ui/Pagination";
import { useMembers } from "../members/useMembers";
import { supabaseMembersRepository } from "../../services/apiMembers";
import { supabaseAttendanceRepository } from "../../services/apiAttendance";
import type { MemberRepository } from "../members/data/repository.types";
import type { AttendanceRepository } from "./serviceTypes";
import { ServiceForm } from "./components/ServiceForm";
import { attendanceKeys, useCreateService, useServices } from "./useServices";
import { formatDemoDate } from "../../utils/formatters";
import { formatServiceTime, serviceDateRange } from "./servicePresentation";

export function AttendancePage({repository=supabaseAttendanceRepository,memberRepository=supabaseMembersRepository}: {
  repository?: AttendanceRepository; memberRepository?: MemberRepository;
}) {
  const navigate=useNavigate();
  const allQuery=useServices(repository,!repository.page);
  const members=useMembers(memberRepository,true,!repository.page);
  const create=useCreateService(repository);
  const [creating,setCreating]=useState(false),[page,setPage]=useState(1);
  const [month,setMonth]=useState(""),[year,setYear]=useState("");
  const range=serviceDateRange(month,year);
  const paged=useQuery({
    queryKey:[...attendanceKeys.services(repository),"page",page,range?.from,range?.to],
    queryFn:()=>repository.page!(page,10,range),enabled:!!repository.page,
  });
  const query=repository.page ? {
    data:paged.data?.rows,loading:paged.isPending,error:paged.isError?"Services could not be loaded. Check your connection and retry.":undefined,
    retry:()=>{void paged.refetch();},
  }:allQuery;
  const services=(query.data ?? []).filter(service=>!range || (service.date>=range.from&&service.date<=range.to));
  return <WorkspacePage connected title="Attendance" description="Create a service and mark registered members present."
    action="Create Service" onAction={()=>setCreating(true)} actionDisabled={query.loading||!!query.error||creating||create.isPending}>
    {creating&&<ServiceForm onCancel={()=>setCreating(false)} onCreate={async draft=>{await create.mutateAsync(draft);setCreating(false);}}/>}
    <Panel title="Services" className="services-panel">
      <div className="service-period-filters" role="group" aria-label="Service date filters">
        <SelectField label="Month" value={month} onChange={event=>{
          const value=event.target.value;setMonth(value);setPage(1);
          if(value&&!year)setYear(new Intl.DateTimeFormat("en-PH",{year:"numeric",timeZone:"Asia/Manila"}).format(new Date()));
        }}>
          <option value="">All months</option>
          {Array.from({length:12},(_,i)=><option key={i} value={String(i+1).padStart(2,"0")}>{new Intl.DateTimeFormat("en-PH",{month:"long",timeZone:"UTC"}).format(new Date(Date.UTC(2020,i,1)))}</option>)}
        </SelectField>
        <TextField label="Year" type="number" inputMode="numeric" min={1} max={9999} placeholder="All years" value={year}
          error={year&&!range?"Enter a four-digit year.":undefined}
          onChange={event=>{setYear(event.target.value.slice(0,4));setPage(1);if(!event.target.value)setMonth("");}}/>
        <Button variant="quiet" aria-label="Reset service filters" onClick={()=>{setMonth("");setYear("");setPage(1);}}><RotateCcw size={18} aria-hidden="true"/></Button>
      </div>
      <QueryState loading={query.loading||(!repository.page&&members.loading)} error={query.error||(!repository.page?members.error:undefined)}
        retry={()=>{query.retry();if(!repository.page)members.retry();}} label="services">
        {services.length ? <>
          <DataTable label="Services" headers={["Service date","Present / members","Attendance"]} pageSize={repository.page?undefined:10} resetKey={`${month}|${year}`}>
            {services.map(service=><tr key={service.id} className="service-view-row" tabIndex={0}
              onDoubleClick={event=>{if(!(event.target as HTMLElement).closest("a,button,input,select"))navigate(`/admin/attendance/${service.id}`);}}
              onKeyDown={event=>{if(event.target===event.currentTarget&&["Enter"," "].includes(event.key)){event.preventDefault();navigate(`/admin/attendance/${service.id}`);}}}>
              <th scope="row"><span className="service-date">{formatDemoDate(service.date)}</span><small className="service-time">{formatServiceTime(service.time)}</small></th>
              <td>{service.presentCount} / {paged.data?.memberTotal??members.data?.length??0}</td>
              <td><Link className="btn primary service-open-link" to={`/admin/attendance/${service.id}`} aria-label={`Open service ${service.date} ${service.time}`}>
                <span className="service-open-desktop">Open attendance</span><span className="service-open-mobile">Open</span><ArrowUpRight size={16} aria-hidden="true"/>
              </Link></td>
            </tr>)}
          </DataTable>
          {repository.page&&paged.data&&<Pagination page={paged.data.page} total={paged.data.total} pageSize={10} onPage={setPage} label="Services" busy={paged.isFetching}/>}
        </>:<EmptyState icon={CalendarDays} title={range?"No services in this period":"No services yet"}>{range?"Choose another month or year to view services.":"Create a service to start taking attendance."}</EmptyState>}
      </QueryState>
    </Panel>
  </WorkspacePage>;
}
