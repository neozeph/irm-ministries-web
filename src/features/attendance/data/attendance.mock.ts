import type { AttendanceSubmission } from "../types";
export const pendingSubmissions: readonly AttendanceSubmission[] = [
  {
    id: "DEMO-P01",
    sessionId: "DEMO-S01",
    name: "Demo Ana claim",
    kind: "member",
    status: "pending",
  },
  {
    id: "DEMO-P02",
    sessionId: "DEMO-S02",
    name: "Demo Visitor Meadow",
    kind: "visitor",
    status: "pending",
  },
];
