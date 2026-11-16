import toast from "react-hot-toast";
import { useState } from "react";
import { ClipboardCheck } from "lucide-react";
import { WorkspacePage } from "../../components/workspace/WorkspacePage";
import { QueryState } from "../../ui/QueryState";
import { DataTable } from "../../ui/DataTable";
import { SelectField } from "../../ui/SelectField";
import { Button } from "../../ui/Button";
import { StatusBadge } from "../../ui/StatusBadge";
import { EmptyState } from "../../ui/EmptyState";
import { useDemoQuery } from "../../hooks/useDemoQuery";
import { formatDemoDate } from "../../utils/formatters";
import { loadAttendance } from "./data/attendance.repository";
import { attendanceDemoRepository } from "./data/attendance.store";
import { SessionForm } from "./components/SessionForm";
import { SubmissionReview } from "./components/SubmissionReview";
import { AttendanceCorrectionForm } from "./components/AttendanceCorrectionForm";
import { AttendanceEntryForm } from "./components/AttendanceEntryForm";
import type { AttendanceRecord } from "./types";
import { TableToolbar } from "../../ui/TableToolbar";
export function AttendanceDemoPage() {
  const query = useDemoQuery(loadAttendance);
  const data = query.data;
  const [session, setSession] = useState("");
  const [creating, setCreating] = useState(false);
  const [correcting, setCorrecting] = useState<string>();
  const [entry, setEntry] = useState<{ record?: AttendanceRecord }>();
  const refresh = () => {
    setCorrecting(undefined);
    setEntry(undefined);
    toast.success("Demonstration attendance updated in memory.");
    query.retry();
  };
  const records = (data?.records ?? []).filter(
    (r) => !session || r.sessionId === session,
  );
  const pending = (data?.submissions ?? []).filter(
    (s) => s.status === "pending" && (!session || s.sessionId === session),
  );
  return (
    <WorkspacePage
      demo
      title="Attendance"
      description="Manage fictional sessions and review demonstration claims."
      action="Create session"
      onAction={() => setCreating(true)}
      actionDisabled={
        creating || !!entry || !!correcting || query.loading || !!query.error
      }
    >
      <QueryState {...query}>
        {entry && (
          <AttendanceEntryForm
            record={entry.record}
            sessionId={session}
            sessions={data?.sessions ?? []}
            members={data?.members ?? []}
            onSaved={(saved) => {
              setSession(saved.sessionId);
              refresh();
            }}
            onCancel={() => setEntry(undefined)}
          />
        )}
        {creating && (
          <SessionForm
            onCreated={(id) => {
              setCreating(false);
              setSession(id);
              refresh();
            }}
            onCancel={() => setCreating(false)}
          />
        )}
        <section className="panel">
          <div className="panel-heading">
            <h2>Attendance records</h2>
            <Button
              onClick={() => setEntry({})}
              disabled={creating || !!entry || !!correcting}
            >
              Record attendance
            </Button>
          </div>
          <TableToolbar label="Attendance filters">
            <SelectField
              label="Attendance session"
              value={session}
              onChange={(e) => setSession(e.target.value)}
            >
              <option value="">All sessions</option>
              {data?.sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </SelectField>
          </TableToolbar>
          <p className="demo-result-count" role="status">
            {records.length} demonstration attendance records;{" "}
            {records.filter((r) => r.kind === "visitor").length} visitor entries
          </p>
          {records.length ? (
            <DataTable
              label="Demonstration attendance"
              pageSize={10}
              resetKey={session}
              headers={[
                "Attendee",
                "Session",
                "Date",
                "Subject",
                "Status",
                "Actions",
              ]}
            >
              {records.map((r) => {
                const s = data?.sessions.find((s) => s.id === r.sessionId);
                return (
                  <tr key={r.id}>
                    <th scope="row">
                      {r.kind === "visitor"
                        ? r.visitorName
                        : (data?.members.find((m) => m.id === r.memberId)
                            ?.name ?? "Unknown demo member")}
                    </th>
                    <td>{s?.title}</td>
                    <td>{s && formatDemoDate(s.date)}</td>
                    <td>{r.kind}</td>
                    <td>
                      <StatusBadge value={r.attendanceStatus ?? "present"} />
                    </td>
                    <td>
                      {r.kind === "member" && (
                        <Button
                          variant="ghost"
                          aria-label={"Edit " + r.id}
                          onClick={() => setEntry({ record: r })}
                        >
                          Edit
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        aria-label={"Correct " + r.id}
                        onClick={() => setCorrecting(r.id)}
                      >
                        Correct
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </DataTable>
          ) : (
            <EmptyState
              icon={ClipboardCheck}
              title="No attendance for this session"
            >
              Choose another session to explore the demonstration records.
            </EmptyState>
          )}
          <h2 className="demo-subheading">Session overview</h2>
          <ul className="demo-session-list">
            {data?.sessions
              .filter((s) => !session || s.id === session)
              .map((s) => (
                <li key={s.id}>
                  <span>
                    {s.title} &middot; {formatDemoDate(s.date)}
                    {s.startTime ? " at " + s.startTime : ""}
                    {s.opens
                      ? " (check-in " + s.opens + " to " + s.closes + ")"
                      : ""}
                  </span>
                  <span>
                    <StatusBadge value={s.status} />
                    <Button
                      variant="quiet"
                      onClick={() => {
                        attendanceDemoRepository.setSessionStatus(
                          s.id,
                          s.status === "open" ? "closed" : "open",
                        );
                        refresh();
                      }}
                    >
                      {s.status === "open" ? "Close" : "Open"} {s.title}
                    </Button>
                  </span>
                </li>
              ))}
          </ul>
        </section>
        {correcting && (
          <AttendanceCorrectionForm
            recordId={correcting}
            members={data?.members ?? []}
            onChanged={refresh}
            onCancel={() => setCorrecting(undefined)}
          />
        )}
        <section className="panel demo-details" aria-label="Submission review">
          <h2>Pending demonstration submissions</h2>
          {pending.map((s) => (
            <SubmissionReview
              key={s.id}
              submission={s}
              members={data?.members ?? []}
              onChanged={refresh}
            />
          ))}
          {!pending.length && <p>No pending claims for this selection.</p>}
          <h3 className="demo-subheading">Reviewed claims</h3>
          <ul className="demo-session-list">
            {data?.submissions
              .filter(
                (s) =>
                  s.status !== "pending" &&
                  (!session || s.sessionId === session),
              )
              .map((s) => (
                <li key={s.id}>
                  <span>
                    {s.name}: {s.status}
                    {s.reason ? " - " + s.reason : ""}
                  </span>
                  <small>{s.reviewedBy}</small>
                </li>
              ))}
          </ul>
        </section>
        <section
          className="panel demo-details"
          aria-label="Attendance correction history"
        >
          <h2>Correction history</h2>
          {data?.corrections.length ? (
            <ul className="demo-session-list">
              {data.corrections.map((c, i) => (
                <li key={i}>
                  <span>
                    {c.recordId}: {c.before.memberId ?? c.before.visitorName} to{" "}
                    {c.after.memberId ?? c.after.visitorName}
                    <br />
                    {c.before.sessionId} /{" "}
                    {c.before.attendanceStatus ?? "present"} to{" "}
                    {c.after.sessionId} /{" "}
                    {c.after.attendanceStatus ?? "present"}
                    <br />
                    {c.reason}
                  </span>
                  <small>
                    {c.actor} &middot;{" "}
                    {new Date(c.at).toLocaleString("en-PH", {
                      timeZone: "Asia/Manila",
                    })}
                  </small>
                </li>
              ))}
            </ul>
          ) : (
            <p>No demonstration corrections yet.</p>
          )}
        </section>
      </QueryState>
    </WorkspacePage>
  );
}
