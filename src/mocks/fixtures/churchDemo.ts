import type { Member } from "../../features/members/types";
import type {
  AttendanceRecord,
  AttendanceSession,
} from "../../features/attendance/types";
import type {
  GivingFund,
  GivingTransaction,
} from "../../features/giving/types";

// Entirely fictional preview records. Never seed these into a real church database.
export const demoMembers: readonly Member[] = [
  {
    id: "DEMO-M01",
    name: "Demo Ana Santos",
    category: "Kababaihan",
    status: "active",
    addedOn: "2026-09-01",
  },
  {
    id: "DEMO-M02",
    name: "Demo Marco Reyes",
    category: "Kalalakihan",
    status: "active",
    addedOn: "2026-09-03",
  },
  {
    id: "DEMO-M03",
    name: "Demo Lina Flores",
    category: "YMO",
    status: "active",
    addedOn: "2026-09-04",
  },
  {
    id: "DEMO-M04",
    name: "Demo Paolo Cruz",
    category: "YWAP",
    status: "active",
    addedOn: "2026-09-05",
  },
  {
    id: "DEMO-M05",
    name: "Demo Mia Luna",
    category: "Kidz",
    status: "active",
    addedOn: "2026-09-06",
  },
  {
    id: "DEMO-M06",
    name: "Demo Noel Garcia",
    category: "Kalalakihan",
    status: "archived",
    addedOn: "2026-09-07",
  },
  {
    id: "DEMO-M07",
    name: "Demo Clara Lim",
    category: "Kababaihan",
    status: "active",
    addedOn: "2026-09-08",
  },
  {
    id: "DEMO-M08",
    name: "Demo Elias Dizon",
    category: "YMO",
    status: "active",
    addedOn: "2026-09-09",
  },
  {
    id: "DEMO-M09",
    name: "Demo Sofia Mendoza",
    category: "YWAP",
    status: "archived",
    addedOn: "2026-09-10",
  },
  {
    id: "DEMO-M10",
    name: "Demo Leo Rivera",
    category: "Kidz",
    status: "active",
    addedOn: "2026-09-11",
  },
];
export const demoSessions: readonly AttendanceSession[] = [
  {
    id: "DEMO-S01",
    title: "Demo Sunday Gathering",
    date: "2026-11-08",
    status: "closed",
  },
  {
    id: "DEMO-S02",
    title: "Demo Midweek Gathering",
    date: "2026-11-04",
    status: "closed",
  },
  {
    id: "DEMO-S03",
    title: "Demo Upcoming Gathering",
    date: "2026-11-15",
    status: "open",
  },
];
export const demoAttendance: readonly AttendanceRecord[] = [
  {
    id: "DEMO-A01",
    sessionId: "DEMO-S01",
    kind: "member",
    memberId: "DEMO-M01",
  },
  {
    id: "DEMO-A02",
    sessionId: "DEMO-S01",
    kind: "member",
    memberId: "DEMO-M02",
  },
  {
    id: "DEMO-A03",
    sessionId: "DEMO-S01",
    kind: "member",
    memberId: "DEMO-M05",
  },
  {
    id: "DEMO-A04",
    sessionId: "DEMO-S01",
    kind: "visitor",
    submissionId: "DEMO-V01",
    visitorName: "Demo Visitor Sage",
  },
  {
    id: "DEMO-A05",
    sessionId: "DEMO-S02",
    kind: "member",
    memberId: "DEMO-M01",
  },
  {
    id: "DEMO-A06",
    sessionId: "DEMO-S02",
    kind: "member",
    memberId: "DEMO-M04",
  },
  {
    id: "DEMO-A07",
    sessionId: "DEMO-S02",
    kind: "visitor",
    submissionId: "DEMO-V02",
    visitorName: "Demo Visitor River",
  },
];
export const demoFunds: readonly GivingFund[] = [
  { id: "DEMO-F01", name: "Demo General Fund" },
  { id: "DEMO-F02", name: "Demo Community Fund" },
];
export const demoTransactions: readonly GivingTransaction[] = [
  {
    id: "DEMO-T01",
    fundId: "DEMO-F01",
    memberId: "DEMO-M01",
    amountMinor: 100000,
    currency: "PHP",
    date: "2026-11-08",
    status: "posted",
  },
  {
    id: "DEMO-T02",
    fundId: "DEMO-F01",
    memberId: "DEMO-M02",
    amountMinor: 150000,
    currency: "PHP",
    date: "2026-11-08",
    status: "posted",
  },
  {
    id: "DEMO-T03",
    fundId: "DEMO-F02",
    memberId: null,
    amountMinor: 50000,
    currency: "PHP",
    date: "2026-11-04",
    status: "posted",
  },
  {
    id: "DEMO-T04",
    fundId: "DEMO-F02",
    memberId: "DEMO-M03",
    amountMinor: 75000,
    currency: "PHP",
    date: "2026-10-28",
    status: "draft",
  },
];
