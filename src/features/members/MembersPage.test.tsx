import { expect, it } from "vitest";
import { render, screen, within } from "../../test/render";
import userEvent from "@testing-library/user-event";
import { MembersPage } from "./MembersPage";
import { demoMembersRepository } from "../../test/fixtures/membersRepository";
it("searches, combines category/status filters, resets no-results and opens details", async () => {
  const user = userEvent.setup();
  render(<MembersPage source="demo" repository={demoMembersRepository} />);
  expect(
    await screen.findByRole("button", { name: "View Demo Ana Santos" }),
  ).toBeInTheDocument();
  await user.type(
    screen.getByRole("searchbox", { name: "Search members" }),
    "  ANA  ",
  );
  expect(
    screen.queryByRole("button", { name: "View Demo Marco Reyes" }),
  ).not.toBeInTheDocument();
  await user.click(
    screen.getByRole("button", { name: "View Demo Ana Santos" }),
  );
  expect(
    screen.getByRole("region", { name: "Member details" }),
  ).toHaveTextContent("DEMO-M01");
  await user.selectOptions(screen.getByLabelText("Group"), "Kidz");
  expect(
    screen.getByRole("heading", { name: "No members match" }),
  ).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Reset filters" }));
  await user.selectOptions(
    screen.getByLabelText("Membership status"),
    "archived",
  );
  const table = screen.getByRole("table");
  expect(within(table).getAllByRole("row")).toHaveLength(3);
});
