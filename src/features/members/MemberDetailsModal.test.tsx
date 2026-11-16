import { expect, it, vi } from "vitest";
import { render, screen } from "../../test/render";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import userEvent from "@testing-library/user-event";
import { MemberDetailsModal } from "./MemberDetailsModal";
import type { MemberRepository } from "./data/repository.types";
const member = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Test Member",
  category: "YWAP" as const,
  status: "active" as const,
  addedOn: "2026-01-01",
  updatedAt: "2026-01-01T00:00:00Z",
  address: "Complete address, Cupang, Muntinlupa City",
  contactNumber: "09123456789",
};
function mount(repository: MemberRepository) {
  render(
    <MemoryRouter
      initialEntries={["/admin/members/" + member.id]}
    >
      <Routes>
        <Route
          path="/admin/members/:memberId"
          element={<MemberDetailsModal id={member.id} repository={repository} onClose={vi.fn()} />}
        />
      </Routes>
    </MemoryRouter>,
  );
}
it("shows a profile dialog, edits, and archives the selected saved member", async () => {
  const repository: MemberRepository = {
    list: vi.fn(),
    get: vi.fn(async () => member),
    save: vi.fn(async () => ({ ...member, name: "Updated Member" })),
    setStatus: vi.fn(async () => ({ ...member, status: "archived" as const })),
  };
  mount(repository);
  await screen.findByText(member.address);
  expect(screen.queryByText(member.id)).not.toBeInTheDocument();
  expect(screen.getByText("TM")).toHaveClass("member-avatar", "group-ywap");
  expect(screen.queryByRole("button", { name: "Reload details" })).not.toBeInTheDocument();
  expect(screen.getByRole("dialog", { name: "Member details" })).toBeInTheDocument();
  expect(screen.queryByText("Membership status")).not.toBeInTheDocument();
  expect(screen.getByText("0912-345-6789")).toBeInTheDocument();
  expect(
    await screen.findByRole("heading", { name: "Test Member" }),
  ).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Edit member" }));
  expect(
    screen.getByRole("dialog", { name: "Edit member" }),
  ).toBeInTheDocument();
  const input = screen.getByLabelText("Full name");
  expect(input).toHaveValue("Test Member");
  await userEvent.clear(input);
  await userEvent.type(input, "Updated Member");
  await userEvent.click(screen.getByRole("button", { name: "Save member" }));
  expect(
    await screen.findByRole("heading", { name: "Updated Member" }),
  ).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Archive member" }));
  expect(
    await screen.findByRole("button", { name: "Restore member" }),
  ).toBeInTheDocument();
  expect(repository.get).toHaveBeenCalledWith(member.id);
});
it("shows a safe not-found state without manufacturing a record", async () => {
  mount({
    list: vi.fn(),
    get: vi.fn(async () => null),
    save: vi.fn(),
    setStatus: vi.fn(),
  });
  expect(
    await screen.findByRole("heading", { name: "Member not found" }),
  ).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Close dialog" })).toBeEnabled();
});
