import { expect, it } from "vitest";
import userEvent from "@testing-library/user-event";
import { render, screen, within } from "../test/render";
import { DataTable } from "./DataTable";
it("paginates rows accessibly, disables boundary controls and resets with filters", async () => {
  const rows = Array.from({ length: 23 }, (_, i) => (
    <tr key={i}>
      <td>Member {i + 1}</td>
    </tr>
  ));
  const { rerender } = render(
    <DataTable
      label="Directory"
      headers={["Name"]}
      pageSize={10}
      resetKey="all"
    >
      {rows}
    </DataTable>,
  );
  expect(within(screen.getByRole("table")).getAllByRole("row")).toHaveLength(
    11,
  );
  expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
  await userEvent.click(screen.getByRole("button", { name: "Next page" }));
  expect(screen.getByText("Member 11")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Next page" }));
  expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
  expect(screen.getByText(/21–23 of 23/)).toBeInTheDocument();
  rerender(
    <DataTable
      label="Directory"
      headers={["Name"]}
      pageSize={10}
      resetKey="filtered"
    >
      {rows.slice(0, 12)}
    </DataTable>,
  );
  expect(screen.getByText("Member 1")).toBeInTheDocument();
  expect(screen.getByText(/1–10 of 12/)).toBeInTheDocument();
});
