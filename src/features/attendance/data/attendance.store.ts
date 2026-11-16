import {
  demoSessions,
  demoAttendance,
} from "../../../mocks/fixtures/churchDemo";
import { readDemoMembers } from "../../members/data/members.store";
import { pendingSubmissions } from "./attendance.mock";
import type {
  AttendanceSession,
  AttendanceRecord,
  AttendanceSubmission,
  AttendanceCorrection,
  AttendanceStatus,
} from "../types";
export interface SessionDraft {
  title: string;
  date: string;
  startTime: string;
  opens: string;
  closes: string;
}
export interface AttendanceEntryDraft {
  memberId: string;
  sessionId: string;
  attendanceStatus: AttendanceStatus;
  reason: string;
}
let sessions: AttendanceSession[] = [],
  records: AttendanceRecord[] = [],
  submissions: AttendanceSubmission[] = [],
  corrections: AttendanceCorrection[] = [];
function reset() {
  sessions = structuredClone([...demoSessions]);
  records = structuredClone([...demoAttendance]);
  submissions = structuredClone([
    ...pendingSubmissions,
    ...demoAttendance.flatMap((r): AttendanceSubmission[] =>
      r.kind === "visitor"
        ? [
            {
              id: r.submissionId,
              sessionId: r.sessionId,
              name: r.visitorName,
              kind: "visitor",
              status: "accepted",
              reviewedBy: "Demo administrator",
            },
          ]
        : [],
    ),
  ]);
  corrections = [];
}
reset();
function duplicate(record: AttendanceRecord, exclude?: string) {
  return records.some(
    (r) =>
      r.id !== exclude &&
      r.sessionId === record.sessionId &&
      (record.kind === "member"
        ? r.memberId === record.memberId
        : r.submissionId === record.submissionId),
  );
}
export const attendanceDemoRepository = {
  reset,
  snapshot() {
    return structuredClone({
      sessions,
      records,
      submissions,
      corrections,
      members: readDemoMembers(),
    });
  },
  createSession(draft: SessionDraft) {
    const date = new Date(draft.date + "T00:00:00Z");
    const validTime = (time: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
    if (
      draft.title.trim().length < 2 ||
      draft.title.trim().length > 100 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(draft.date) ||
      !Number.isFinite(date.getTime()) ||
      date.toISOString().slice(0, 10) !== draft.date ||
      ![draft.startTime, draft.opens, draft.closes].every(validTime) ||
      draft.opens > draft.closes
    )
      throw new Error(
        "Enter a title, valid date/time, and a check-in opening time no later than closing time.",
      );
    const session: AttendanceSession = {
      ...draft,
      title: draft.title.trim(),
      id: "DEMO-S-" + crypto.randomUUID(),
      status: "closed",
    };
    sessions = [...sessions, session];
    return structuredClone(session);
  },
  saveEntry(draft: AttendanceEntryDraft, id?: string) {
    if (!sessions.some((s) => s.id === draft.sessionId))
      throw new Error("Session not found.");
    if (!readDemoMembers().some((m) => m.id === draft.memberId))
      throw new Error("Member not found.");
    if (!["present", "absent", "excused"].includes(draft.attendanceStatus))
      throw new Error("Choose a valid attendance status.");
    const before = id ? records.find((r) => r.id === id) : undefined;
    if (id && !before) throw new Error("Record not found.");
    if (before?.kind === "visitor")
      throw new Error("Use the visitor subject-correction workflow.");
    if (before && (!draft.reason.trim() || draft.reason.trim().length > 500))
      throw new Error(
        "A correction reason of up to 500 characters is required.",
      );
    const after: AttendanceRecord = {
      id: id ?? "DEMO-A-" + crypto.randomUUID(),
      kind: "member",
      memberId: draft.memberId,
      sessionId: draft.sessionId,
      attendanceStatus: draft.attendanceStatus,
    };
    if (duplicate(after, id))
      throw new Error("This member is already recorded in this session.");
    if (
      before &&
      before.memberId === after.memberId &&
      before.sessionId === after.sessionId &&
      (before.attendanceStatus ?? "present") === after.attendanceStatus
    )
      throw new Error(
        "Change the member, service, or attendance status before saving.",
      );
    if (before) {
      corrections = [
        ...corrections,
        {
          recordId: before.id,
          before: structuredClone(before),
          after: structuredClone(after),
          reason: draft.reason.trim(),
          actor: "Demo administrator",
          at: new Date().toISOString(),
        },
      ];
      records = records.map((r) => (r.id === id ? after : r));
    } else records = [...records, after];
    return structuredClone(after);
  },
  setSessionStatus(id: string, status: AttendanceSession["status"]) {
    const session = sessions.find((s) => s.id === id);
    if (!session) throw new Error("Session not found.");
    sessions = sessions.map((s) => (s.id === id ? { ...s, status } : s));
  },
  review(
    id: string,
    decision: "accept" | "reject",
    memberId?: string,
    reason?: string,
  ): AttendanceRecord | null {
    const submission = submissions.find((s) => s.id === id);
    if (!submission || submission.status !== "pending")
      throw new Error(
        "This claim has already been reviewed or is unavailable.",
      );
    if (decision === "reject") {
      if (!reason?.trim()) throw new Error("A rejection reason is required.");
      submissions = submissions.map((s) =>
        s.id === id
          ? {
              ...s,
              status: "rejected",
              reason: reason.trim(),
              reviewedAt: new Date().toISOString(),
              reviewedBy: "Demo administrator",
            }
          : s,
      );
      // Rejected claims create no attendance; the return value is unused for rejection.
      return null;
    }
    if (submission.kind === "member" && !memberId)
      throw new Error("Choose the matching demonstration member explicitly.");
    if (memberId && !readDemoMembers().some((m) => m.id === memberId))
      throw new Error("Member not found.");
    const record: AttendanceRecord = memberId
      ? {
          id: "DEMO-A-" + crypto.randomUUID(),
          sessionId: submission.sessionId,
          kind: "member",
          memberId,
        }
      : {
          id: "DEMO-A-" + crypto.randomUUID(),
          sessionId: submission.sessionId,
          kind: "visitor",
          submissionId: submission.id,
          visitorName: submission.name,
        };
    if (duplicate(record))
      throw new Error("This subject is already recorded in this session.");
    records = [...records, record];
    submissions = submissions.map((s) =>
      s.id === id
        ? {
            ...s,
            status: "accepted",
            reviewedAt: new Date().toISOString(),
            reviewedBy: "Demo administrator",
          }
        : s,
    );
    return structuredClone(record);
  },
  correct(id: string, memberId: string, reason: string) {
    const before = records.find((r) => r.id === id);
    if (!before) throw new Error("Record not found.");
    if (!reason.trim()) throw new Error("A correction reason is required.");
    if (!readDemoMembers().some((m) => m.id === memberId))
      throw new Error("Member not found.");
    if (before.kind === "member" && before.memberId === memberId)
      throw new Error("Choose a different subject for a correction.");
    const after: AttendanceRecord = {
      id: before.id,
      sessionId: before.sessionId,
      kind: "member",
      memberId,
      attendanceStatus: before.attendanceStatus ?? "present",
    };
    if (duplicate(after, id))
      throw new Error("This member is already recorded in this session.");
    corrections = [
      ...corrections,
      {
        recordId: id,
        before: structuredClone(before),
        after: structuredClone(after),
        reason: reason.trim(),
        actor: "Demo administrator",
        at: new Date().toISOString(),
      },
    ];
    records = records.map((r) => (r.id === id ? after : r));
  },
};
