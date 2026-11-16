import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { formatDemoDate } from "../../utils/formatters";
import { formatServiceTime } from "./servicePresentation";
import { Link, useParams } from "react-router-dom";
import { WorkspacePage } from "../../components/workspace/WorkspacePage";
import { Panel } from "../../ui/Panel";
import { QueryState } from "../../ui/QueryState";
import { supabaseAttendanceRepository } from "../../services/apiAttendance";
import { supabaseMembersRepository } from "../../services/apiMembers";
import { useMembers } from "../members/useMembers";
import type { MemberRepository } from "../members/data/repository.types";
import type { AttendanceRepository } from "./serviceTypes";
import {
  useAttendanceUpdates,
  useServiceAttendance,
} from "./useServiceAttendance";
import { ServiceAttendanceTable } from "./components/ServiceAttendanceTable";

export function ServiceAttendancePage({
  repository = supabaseAttendanceRepository,
  memberRepository = supabaseMembersRepository,
}: {
  repository?: AttendanceRepository;
  memberRepository?: MemberRepository;
}) {
  const { serviceId = "" } = useParams();
  return (
    <ServiceDetails
      key={serviceId}
      serviceId={serviceId}
      repository={repository}
      memberRepository={memberRepository}
    />
  );
}
function ServiceDetails({
  serviceId,
  repository,
  memberRepository,
}: {
  serviceId: string;
  repository: AttendanceRepository;
  memberRepository: MemberRepository;
}) {
  const [exportContainer,setExportContainer] = useState<HTMLDivElement | null>(null);
  const { service, records, retry } = useServiceAttendance(
      repository,
      serviceId,
    ),
    members = useMembers(memberRepository, true),
    updates = useAttendanceUpdates(repository, serviceId);
  const loading =
    service.isPending ||
    members.loading ||
    (!!service.data && records.isPending);
  const error = service.isError
    ? "Service could not be loaded. Check your connection and administrator access."
    : records.isError
      ? "Attendance could not be loaded. Refresh before marking members."
      : members.error;
  return (
    <WorkspacePage
      title="Sunday Service"
      description=""
      connected
    >
      {service.data && <p className="service-datetime">{formatDemoDate(service.data.date)} <span aria-hidden="true">&middot;</span> {formatServiceTime(service.data.time)}</p>}
      <nav className="service-navigation" aria-label="Service navigation">
        <Link to="/admin/attendance" className="text-link service-back-link"><ArrowLeft size={18} aria-hidden="true"/>Back to Services</Link>
        <div ref={setExportContainer}/>
      </nav>
      <QueryState
        loading={loading}
        error={error}
        retry={() => {
          retry();
          members.retry();
        }}
        label="service attendance"
      >
        {service.data ? (
          <section className="panel" aria-label="Member attendance">
            <div className="attendance-heading">
              <h2>Attendance</h2>
              <p role="status" className="attendance-total">
                {
                  (members.data ?? []).filter((m) =>
                    records.data?.some(
                      (r) => r.memberId === m.id && r.isPresent,
                    ),
                  ).length
                }{" "}
                present / {members.data?.length ?? 0} members
              </p>
            </div>
            <ServiceAttendanceTable
              exportContainer={exportContainer}
              service={service.data}
              members={members.data ?? []}
              records={records.data ?? []}
              saving={updates.saving}
              errors={updates.errors}
              onChange={updates.save}
            />
          </section>
        ) : (
          <Panel title="Service not found">
            <p>This service does not exist or is no longer available.</p>
          </Panel>
        )}
      </QueryState>
    </WorkspacePage>
  );
}
