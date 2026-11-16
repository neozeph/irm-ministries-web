import { expect, it } from "vitest";
import { render, screen } from "../../test/render";
import userEvent from "@testing-library/user-event";
import { ReportsPage } from "./ReportsPage";
it("derives reports from fixtures and applies category filters", async () => {
  render(<ReportsPage />);
  await screen.findByRole("table", { name: "Demonstration report" });
  expect(screen.getByTestId("report-members")).toHaveTextContent("10");
  await userEvent.selectOptions(
    screen.getByLabelText("Report category"),
    "Kidz",
  );
  expect(screen.getByTestId("report-members")).toHaveTextContent("2");
  expect(screen.getByRole("table")).toHaveTextContent("Kidz");
  expect(screen.getByRole("table")).not.toHaveTextContent("Kalalakihan");
});
