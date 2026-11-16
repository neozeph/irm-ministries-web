import { attendanceDemoRepository } from "./data/attendance.store";
import { beforeEach, expect, it } from "vitest";
import { render, screen, within } from "../../test/render";
import userEvent from "@testing-library/user-event";
import { AttendanceDemoPage as AttendancePage } from "./AttendanceDemoPage";
beforeEach(() => attendanceDemoRepository.reset());
it("records and edits attendance in a modal with session-bound date, status and correction history", async () => {
  render(<AttendancePage />);
  await screen.findByRole("table", { name: "Demonstration attendance" });
  const user = userEvent.setup();
  const trigger = screen.getByRole("button", { name: "Record attendance" });
  await user.click(trigger);
  let dialog = screen.getByRole("dialog", {
    name: "Record demonstration attendance",
  });
  await user.click(
    within(dialog).getByRole("button", { name: "Save attendance" }),
  );
  expect(
    await within(dialog).findByText("Choose a member."),
  ).toBeInTheDocument();
  await user.selectOptions(within(dialog).getByLabelText("Member"), "DEMO-M03");
  await user.selectOptions(
    within(dialog).getByLabelText("Service / session"),
    "DEMO-S03",
  );
  const selected = attendanceDemoRepository
    .snapshot()
    .sessions.find((s) => s.id === "DEMO-S03")!;
  expect(within(dialog).getByLabelText("Attendance date")).toHaveValue(
    selected.date,
  );
  expect(within(dialog).getByLabelText("Attendance date")).toHaveAttribute(
    "readonly",
  );
  await user.click(
    within(dialog).getByRole("button", { name: "Save attendance" }),
  );
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  const saved = attendanceDemoRepository
    .snapshot()
    .records.find(
      (r) => r.sessionId === "DEMO-S03" && r.memberId === "DEMO-M03",
    )!;
  await user.click(
    await screen.findByRole("button", { name: "Edit " + saved.id }),
  );
  dialog = screen.getByRole("dialog", {
    name: "Edit demonstration attendance",
  });
  expect(within(dialog).getByLabelText("Member")).toHaveValue("DEMO-M03");
  expect(within(dialog).getByLabelText("Service / session")).toHaveValue(
    "DEMO-S03",
  );
  await user.selectOptions(
    within(dialog).getByLabelText("Attendance status"),
    "excused",
  );
  await user.click(
    within(dialog).getByRole("button", { name: "Save attendance" }),
  );
  expect(
    await within(dialog).findByText("A correction reason is required."),
  ).toBeInTheDocument();
  await user.type(
    within(dialog).getByLabelText("Correction reason"),
    "Corrected attendance status",
  );
  await user.click(
    within(dialog).getByRole("button", { name: "Save attendance" }),
  );
  expect(
    await screen.findByRole("region", {
      name: "Attendance correction history",
    }),
  ).toHaveTextContent("Corrected attendance status");
  expect(
    attendanceDemoRepository.snapshot().records.find((r) => r.id === saved.id)
      ?.attendanceStatus,
  ).toBe("excused");
});
it("shows duplicate errors inside the attendance dialog and cancels without writing", async () => {
  render(<AttendancePage />);
  await screen.findByRole("table", { name: "Demonstration attendance" });
  const user = userEvent.setup();
  const before = attendanceDemoRepository.snapshot().records.length;
  await user.click(screen.getByRole("button", { name: "Record attendance" }));
  const dialog = screen.getByRole("dialog");
  await user.selectOptions(within(dialog).getByLabelText("Member"), "DEMO-M01");
  await user.selectOptions(
    within(dialog).getByLabelText("Service / session"),
    "DEMO-S01",
  );
  await user.click(
    within(dialog).getByRole("button", { name: "Save attendance" }),
  );
  expect(
    await within(dialog).findByText(/already recorded/),
  ).toBeInTheDocument();
  expect(within(dialog).getByLabelText("Member")).toHaveValue("DEMO-M01");
  await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(attendanceDemoRepository.snapshot().records).toHaveLength(before);
  expect(
    screen.getByRole("button", { name: "Record attendance" }),
  ).toHaveFocus();
});
it("filters attendance by session and distinguishes accepted visitors", async () => {
  render(<AttendancePage />);
  await screen.findByRole("table", { name: "Demonstration attendance" });
  await userEvent.selectOptions(
    screen.getByLabelText("Attendance session"),
    "DEMO-S02",
  );
  expect(screen.getByRole("table")).toHaveTextContent("Demo Midweek Gathering");
  expect(screen.getByRole("table")).not.toHaveTextContent(
    "Demo Sunday Gathering",
  );
  expect(screen.getByRole("table")).toHaveTextContent("Demo Visitor River");
  await userEvent.selectOptions(
    screen.getByLabelText("Attendance session"),
    "DEMO-S03",
  );
  expect(
    screen.getByRole("heading", { name: "No attendance for this session" }),
  ).toBeInTheDocument();
});

it("creates a session and opens it through the interface", async () => {
  render(<AttendancePage />);
  await screen.findByRole("table", { name: "Demonstration attendance" });
  await userEvent.click(screen.getByRole("button", { name: "Create session" }));
  const form = screen.getByRole("form", {
    name: "Create demonstration session",
  });
  await userEvent.type(
    within(form).getByLabelText("Session title"),
    "Demo UI Gathering",
  );
  await userEvent.click(
    within(form).getByRole("button", { name: "Create session" }),
  );
  const open = await screen.findByRole("button", {
    name: "Open Demo UI Gathering",
  });
  await userEvent.click(open);
  expect(
    await screen.findByRole("button", { name: "Close Demo UI Gathering" }),
  ).toBeInTheDocument();
});
it("accepts a pending visitor and updates displayed attendance", async () => {
  render(<AttendancePage />);
  await screen.findByRole("table", { name: "Demonstration attendance" });
  await userEvent.click(
    screen.getByRole("button", { name: "Accept Demo Visitor Meadow" }),
  );
  expect(
    await screen.findByRole("table", { name: "Demonstration attendance" }),
  ).toHaveTextContent("Demo Visitor Meadow");
  expect(
    screen.queryByRole("button", { name: "Accept Demo Visitor Meadow" }),
  ).not.toBeInTheDocument();
});
