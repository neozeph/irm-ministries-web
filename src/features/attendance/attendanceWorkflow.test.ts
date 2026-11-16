import { beforeEach, expect, it } from "vitest";
import { attendanceDemoRepository as repo } from "./data/attendance.store";
beforeEach(() => repo.reset());
it("records and edits member attendance with duplicate protection and immutable correction history", () => {
  const draft = {
    memberId: "DEMO-M03",
    sessionId: "DEMO-S03",
    attendanceStatus: "present" as const,
    reason: "",
  };
  const saved = repo.saveEntry(draft);
  expect(saved.id).toBeTruthy();
  expect(() =>
    repo.saveEntry({ ...draft, attendanceStatus: "absent" }),
  ).toThrow(/already/);
  expect(() =>
    repo.saveEntry({ ...draft, attendanceStatus: "excused" }, saved.id),
  ).toThrow(/reason/);
  const updated = repo.saveEntry(
    {
      ...draft,
      attendanceStatus: "excused",
      reason: "Corrected service attendance",
    },
    saved.id,
  );
  expect(updated.id).toBe(saved.id);
  expect(
    repo.snapshot().corrections.slice(-1)[0]?.before.attendanceStatus,
  ).toBe("present");
  expect(repo.snapshot().corrections.slice(-1)[0]?.after.attendanceStatus).toBe(
    "excused",
  );
  expect(() => repo.saveEntry({ ...draft, sessionId: "missing" })).toThrow(
    /Session/,
  );
  expect(() => repo.saveEntry({ ...draft, memberId: "missing" })).toThrow(
    /Member/,
  );
});
it("creates and opens a session with validated same-day check-in windows", () => {
  expect(() =>
    repo.createSession({
      title: "X",
      date: "bad",
      startTime: "08:00",
      opens: "09:00",
      closes: "07:00",
    }),
  ).toThrow();
  const session = repo.createSession({
    title: "Demo New Session",
    date: "2026-12-01",
    startTime: "08:00",
    opens: "07:30",
    closes: "09:00",
  });
  expect(session.status).toBe("closed");
  repo.setSessionStatus(session.id, "open");
  expect(
    repo.snapshot().sessions.find((s) => s.id === session.id)?.status,
  ).toBe("open");
});
it("accepts a visitor once, requires explicit member matching and prevents duplicates", () => {
  const accepted = repo.review("DEMO-P02", "accept");
  expect(accepted?.kind).toBe("visitor");
  expect(() => repo.review("DEMO-P02", "accept")).toThrow();
  expect(() => repo.review("DEMO-P01", "accept")).toThrow();
  expect(() => repo.review("DEMO-P01", "accept", "DEMO-M01")).toThrow(
    /already/,
  );
  const record = repo.review("DEMO-P01", "accept", "DEMO-M03");
  expect(record?.memberId).toBe("DEMO-M03");
});
it("requires rejection/correction reasons and retains the previous subject", () => {
  expect(() => repo.review("DEMO-P01", "reject", undefined, "")).toThrow();
  repo.review("DEMO-P01", "reject", undefined, "Duplicate claim");
  expect(
    repo.snapshot().submissions.find((s) => s.id === "DEMO-P01")?.status,
  ).toBe("rejected");
  expect(() => repo.correct("DEMO-A01", "DEMO-M03", "")).toThrow();
  repo.correct("DEMO-A01", "DEMO-M03", "Incorrect member match");
  const history = repo.snapshot().corrections[0];
  expect(history.before.memberId).toBe("DEMO-M01");
  expect(history.after.memberId).toBe("DEMO-M03");
  expect(history.reason).toBe("Incorrect member match");
  expect(history.actor).toBe("Demo administrator");
});
