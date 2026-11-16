import { expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { render, screen, within } from "../../test/render";
import { GroupsPage } from "./GroupsPage";
it("shows all approved primary groups from authorized members without inventing leaders or group CRUD", async () => {
  const repository = {
    list: vi.fn(async () => [
      {
        id: "one",
        name: "Test Member",
        category: "YWAP" as const,
        status: "active" as const,
        addedOn: "2026-01-01",
      },
      {
        id: "two",
        name: "Second Member",
        category: "YWAP" as const,
        status: "visitor" as const,
        addedOn: "2026-01-01",
      },
    ]),
    save: vi.fn(),
    setStatus: vi.fn(),
  };
  render(
    <MemoryRouter
    >
      <GroupsPage repository={repository} />
    </MemoryRouter>,
  );
  const group = await screen.findByRole("region", { name: "YWAP" });
  expect(group.querySelector(".group-count")).toHaveClass("group-ywap");
  expect(group.querySelector(".group-color-dot")).toBeNull();
  expect(within(group).getByText("2")).toBeInTheDocument();
  expect(within(group).getByText(/1 active/)).toBeInTheDocument();
  expect(
    within(group).getByRole("link", { name: "View members" }),
  ).toHaveAttribute("href", "/admin/members?group=YWAP");
  expect(screen.getByRole("region", { name: "Kidz" })).toHaveTextContent(
    "No members assigned",
  );
  expect(
    screen.queryByRole("button", { name: "Add group" }),
  ).not.toBeInTheDocument();
});
it("shows a safe repository error rather than sample group counts", async () => {
  render(
    <MemoryRouter
    >
      <GroupsPage
        repository={{
          list: vi.fn(async () => {
            throw new Error("private details");
          }),
          save: vi.fn(),
          setStatus: vi.fn(),
        }}
      />
    </MemoryRouter>,
  );
  expect(
    await screen.findByText(/Members could not be loaded/),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("region", { name: "YWAP" }),
  ).not.toBeInTheDocument();
  expect(screen.queryByText("private details")).not.toBeInTheDocument();
});
