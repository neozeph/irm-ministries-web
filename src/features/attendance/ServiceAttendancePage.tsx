import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { formatDemoDate } from "../../utils/formatters";
import { formatServiceTime } from "./servicePresentation";
import { WorkspacePage } from "../../components/workspace/WorkspacePage";
import { Panel } from "../../ui/Panel";
import { QueryState } from "../../ui/QueryState";
import { supabaseAttendanceRepository } from "../../services/apiAttendance";
import { exportRecords } from "../../services/apiExports";
import type { AttendanceRepository } from "./serviceTypes";
import { useAttendanceUpdates, useServiceAttendance } from "./useServiceAttendance";
import { ServiceAttendanceTable } from "./components/ServiceAttendanceTable";

export function ServiceAttendancePage({ repository = supabaseAttendanceRepository }: { repository?: AttendanceRepository }) {
  const { serviceId = "" } = useParams();
  return <ServiceDetails key={serviceId} serviceId={serviceId} repository={repository} />;
}

function ServiceDetails({ serviceId, repository }: { serviceId: string; repository: AttendanceRepository }) {
  const [exportContainer, setExportContainer] = useState<HTMLDivElement | null>(null);
  const [search, setSearch] = useState(""), [term, setTerm] = useState(""), [group, setGroup] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setTerm(search), 250);
    return () => clearTimeout(timer);
  }, [search]);
  const key = JSON.stringify([term, group]);
  const [position, setPosition] = useState({ key, page: 1 });
  const page = position.key === key ? position.page : 1;
  const { service, records: roster, retry } = useServiceAttendance(repository, serviceId, { search: term, group, page, size: 20 });
  const updates = useAttendanceUpdates(repository, serviceId);
  const data = roster.data;
  return (
    <WorkspacePage title="Sunday Service" description="" connected>
      {service.data && <p className="service-datetime">{formatDemoDate(service.data.date)} <span aria-hidden="true">&middot;</span> {formatServiceTime(service.data.time)}</p>}
      <nav className="service-navigation" aria-label="Service navigation">
        <Link to="/admin/attendance" className="text-link service-back-link"><ArrowLeft size={18} aria-hidden="true" />Back to Services</Link>
        <div ref={setExportContainer} />
      </nav>
      <QueryState loading={service.isPending} error={service.isError ? "Service could not be loaded. Check your access and try again." : undefined} retry={retry} label="service attendance">
        {service.data ? (
          <section className="panel" aria-label="Member attendance">
            <div className="attendance-heading">
              <h2>Attendance</h2>
              {data && <p role="status" className="attendance-total">{data.presentTotal} present / {data.memberTotal} members</p>}
            </div>
            <ServiceAttendanceTable
              members={data?.members ?? []} records={data?.records ?? []}
              memberTotal={data?.memberTotal ?? 0} total={data?.total ?? 0} page={data?.page ?? page}
              search={search} group={group}
              onSearch={value => { setSearch(value); setPosition({ key, page: 1 }); }}
              onGroup={value => { setGroup(value); setPosition({ key, page: 1 }); }}
              onReset={() => { setSearch(""); setTerm(""); setGroup(""); setPosition({ key, page: 1 }); }}
              onPage={next => setPosition({ key, page: next })}
              loading={roster.isPending} refreshing={roster.isFetching}
              error={roster.isError ? "Attendance could not be loaded. Refresh before marking members." : undefined} retry={retry}
              exportContainer={exportContainer} saving={updates.saving} errors={updates.errors} onChange={updates.save}
              onExport={(format, allowed) => exportRecords("attendance", { serviceId, search, group }, format, allowed, {
                title: "IRM Ministries - Cupang", subtitle: service.data!.date + " · " + service.data!.time,
                filename: "irm-attendance-" + service.data!.date + "-" + service.data!.time.replace(":", ""),
                summary: [String(data?.presentTotal ?? 0) + " Present / " + (data?.memberTotal ?? 0) + " Members"],
              })}
            />
          </section>
        ) : <Panel title="Service not found"><p>This service does not exist or is no longer available.</p></Panel>}
      </QueryState>
    </WorkspacePage>
  );
}
