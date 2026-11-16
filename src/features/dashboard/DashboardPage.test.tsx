import { expect, it } from "vitest";
import { render, screen } from "../../test/render";
import { MemoryRouter } from "react-router-dom";
import { DashboardPage } from "./DashboardPage";
it("shows derived demo metrics and working feature destinations", async () => {
  render(
    <MemoryRouter
    >
      <DashboardPage />
    </MemoryRouter>,
  );
  expect(await screen.findByTestId("dashboard-members")).toHaveTextContent(
    "10",
  );
  expect(screen.getByTestId("dashboard-active")).toHaveTextContent("8");
  expect(screen.getByTestId("dashboard-giving")).toHaveTextContent("3,000.00");
  expect(screen.getByRole("link", { name: "Open members" })).toHaveAttribute(
    "href",
    "/admin/members",
  );
  expect(screen.getByText(/Demonstration data/)).toBeInTheDocument();
});

it("changes date-sensitive summaries with the demonstration period", async () => {
  render(
    <MemoryRouter
    >
      <DashboardPage />
    </MemoryRouter>,
  );
  await screen.findByTestId("dashboard-members");
  const { default: userEvent } = await import("@testing-library/user-event");
  await userEvent.selectOptions(
    screen.getByLabelText("Demonstration period"),
    "2026-10",
  );
  expect(screen.getByTestId("dashboard-giving")).toHaveTextContent("0.00");
  expect(
    screen.getByRole("heading", { name: "No sessions in this period" }),
  ).toBeInTheDocument();
});
