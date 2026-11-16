import { expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import userEvent from "@testing-library/user-event";
import { fireEvent, render, screen, within } from "../../test/render";
import { MembershipReportsPage } from "./MembershipReportsPage";
import type { MemberRepository } from "../members/data/repository.types";
const list = () => [
  {
    id: "one",
    name: "Fictional Ana",
    category: "Kidz" as const,
    status: "active" as const,
    addedOn: "2026-11-01",
  },
  {
    id: "two",
    name: "Fictional Ben",
    category: "Kidz" as const,
    status: "archived" as const,
    addedOn: "2026-11-02",
  },
  {
    id: "three",
    name: "Fictional Cam",
    category: "YWAP" as const,
    status: "active" as const,
    addedOn: "2026-10-31",
  },
];
function mount(rows = list()) {
  const repository: MemberRepository = {
    list: vi.fn(async () => rows),
    save: vi.fn(),
    setStatus: vi.fn(),
  };
  render(
    <MemoryRouter
    >
      <MembershipReportsPage repository={repository} />
    </MemoryRouter>,
  );
}
it("applies combined status/category/inclusive date filters and resets the full report", async () => {
  mount();
  await screen.findByRole("table", { name: "Matching members" });
  const user = userEvent.setup();
  await user.selectOptions(screen.getByLabelText("Member group"), "Kidz");
  fireEvent.change(screen.getByLabelText("Added from"), {
    target: { value: "2026-11-01" },
  });
  fireEvent.change(screen.getByLabelText("Added through"), {
    target: { value: "2026-11-02" },
  });
  expect(screen.getByTestId("membership-matches")).toHaveTextContent("2");
  await user.selectOptions(screen.getByLabelText("Member status"), "archived");
  expect(screen.getByTestId("membership-matches")).toHaveTextContent("1");
  expect(
    within(screen.getByRole("table", { name: "Matching members" })).getByRole(
      "link",
      { name: "Fictional Ben" },
    ),
  ).toHaveAttribute("href", "/admin/members/two");
  expect(
    screen.getByRole("table", { name: "Membership category totals" }),
  ).toHaveTextContent("Kidz");
  await user.click(screen.getByRole("button", { name: "Reset filters" }));
  expect(screen.getByTestId("membership-matches")).toHaveTextContent("3");
  expect(screen.getByLabelText("Added from")).toHaveValue("");
});
it("hides results for an inverted range and recovers through reset", async () => {
  mount();
  await screen.findByRole("table", { name: "Matching members" });
  fireEvent.change(screen.getByLabelText("Added from"), {
    target: { value: "2026-11-03" },
  });
  fireEvent.change(screen.getByLabelText("Added through"), {
    target: { value: "2026-11-01" },
  });
  expect(
    screen.getByText(/Start date must be on or before/),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("table", { name: "Matching members" }),
  ).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Reset filters" }));
  expect(
    await screen.findByRole("table", { name: "Matching members" }),
  ).toBeInTheDocument();
});
it("distinguishes an empty directory from no matching records", async () => {
  mount();
  await screen.findByRole("table", { name: "Matching members" });
  await userEvent.selectOptions(screen.getByLabelText("Member group"), "YMO");
  expect(
    screen.getByRole("heading", { name: "No matching members" }),
  ).toBeInTheDocument();
  expect(screen.getByTestId("membership-matches")).toHaveTextContent("0");
});
it("shows the directory empty state without inventing report records", async () => {
  mount([]);
  expect(
    await screen.findByRole("heading", { name: "No members yet" }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("table", { name: "Matching members" }),
  ).not.toBeInTheDocument();
});
