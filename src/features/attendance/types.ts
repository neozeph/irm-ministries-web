export interface AttendanceSession {
  id: string;
  title: string;
  date: string;
  status: "open" | "closed";
  startTime?: string;
  opens?: string;
  closes?: string;
}
export type AttendanceStatus = "present" | "absent" | "excused";
export type AttendanceRecord = {
  id: string;
  sessionId: string;
  attendanceStatus?: AttendanceStatus;
} & (
  | {
      kind: "member";
      memberId: string;
      submissionId?: never;
      visitorName?: never;
    }
  | {
      kind: "visitor";
      memberId?: never;
      submissionId: string;
      visitorName: string;
    }
);

export interface AttendanceSubmission {
  id: string;
  sessionId: string;
  name: string;
  kind: "member" | "visitor";
  status: "pending" | "accepted" | "rejected";
  reason?: string;
  reviewedAt?: string;
  reviewedBy?: string;
}
export interface AttendanceCorrection {
  recordId: string;
  before: AttendanceRecord;
  after: AttendanceRecord;
  reason: string;
  actor: string;
  at: string;
}
