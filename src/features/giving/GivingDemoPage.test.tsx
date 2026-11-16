import { expect, it } from "vitest";
import { render, screen } from "../../test/render";
import userEvent from "@testing-library/user-event";
import { GivingDemoPage as GivingPage } from "./GivingDemoPage";
it("filters demo giving by fund/date, opens details and derives posted totals", async () => {
  render(<GivingPage />);
  await screen.findByText("DEMO-T01");
  expect(screen.getByTestId("giving-total")).toHaveTextContent("3,000.00");
  await userEvent.selectOptions(screen.getByLabelText("Fund"), "DEMO-F02");
  expect(screen.getByTestId("giving-total")).toHaveTextContent("500.00");
  await userEvent.click(screen.getByRole("button", { name: "View DEMO-T03" }));
  expect(
    screen.getByRole("region", { name: "Transaction details" }),
  ).toHaveTextContent("Anonymous");
  await userEvent.type(screen.getByLabelText("From date"), "2026-12-01");
  expect(
    screen.getByRole("heading", { name: "No transactions match" }),
  ).toBeInTheDocument();
  expect(screen.getByTestId("giving-total")).toHaveTextContent("0.00");
});
