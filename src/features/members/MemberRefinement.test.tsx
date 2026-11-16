import { expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import userEvent from "@testing-library/user-event";
import { render, screen, within } from "../../test/render";
import { MembersPage } from "./MembersPage";
import { exportSheet } from "../../utils/exports";
import type { MemberRepository } from "./data/repository.types";
import type { Member } from "./types";
vi.mock("../../utils/exports", async (original) => ({
  ...(await original<typeof import("../../utils/exports")>()),
  exportSheet: vi.fn(async () => {}),
}));
const member: Member = {
  id: "internal-id",
  name: "Ana Santos",
  category: "YWAP",
  status: "inactive",
  contactNumber: "09123456789",
  address: "Cupang",
  addedOn: "2026-11-01",
  updatedAt: "2026-11-01T00:00:00Z",
};
function mount() {
  const repo: MemberRepository = {
    list: vi.fn(async () => [member]),
    save: vi.fn(async (draft) => ({ ...member, ...draft, category: "YWAP" })),
    setStatus: vi.fn(),
    remove: vi.fn(async () => {}),
  };
  render(
    <MemoryRouter
    >
      <MembersPage source="supabase" repository={repo} />
    </MemoryRouter>,
  );
  return repo;
}
it("shows clean initials rows and opens populated edits through the keyboard menu", async () => {
  const repo = mount();
  await screen.findByRole("table", { name: "Members" });
  expect(screen.queryByText(member.id)).not.toBeInTheDocument();
  expect(screen.getByText("AS")).toHaveClass("group-ywap");
  const trigger = screen.getByRole("button", {
    name: "Actions for Ana Santos",
  });
  trigger.focus();
  const user = userEvent.setup();
  await user.keyboard("{ArrowDown}");
  expect(screen.getByRole("menuitem", { name: "View" })).toHaveFocus();
  await user.keyboard("{ArrowDown}{Enter}");
  const dialog = screen.getByRole("dialog", { name: "Edit member" });
  expect(within(dialog).getByLabelText("Contact Number")).toHaveValue(
    "0912-345-6789",
  );
  expect(within(dialog).getByLabelText("Address")).toHaveValue(member.address);
  expect(within(dialog).getByLabelText("Status")).toHaveValue("inactive");
  await user.selectOptions(within(dialog).getByLabelText("Status"), "visitor");
  await user.click(within(dialog).getByRole("button", { name: "Save member" }));
  expect(repo.save).toHaveBeenCalledWith(
    expect.objectContaining({
      status: "visitor",
      contactNumber: member.contactNumber,
      address: member.address,
    }),
    member.id,
    member.updatedAt,
  );
});
it("requires confirmation for deletion, preserves on cancel, and removes only the confirmed row", async () => {
  const repo = mount();
  await screen.findByRole("table", { name: "Members" });
  const user = userEvent.setup();
  const openDelete = async () => {
    await user.click(
      screen.getByRole("button", { name: "Actions for Ana Santos" }),
    );
    await user.click(screen.getByRole("menuitem", { name: "Delete" }));
  };
  await openDelete();
  await user.click(
    within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel" }),
  );
  expect(repo.remove).not.toHaveBeenCalled();
  await openDelete();
  await user.click(
    within(screen.getByRole("dialog")).getByRole("button", {
      name: "Delete member",
    }),
  );
  expect(await screen.findByText("Member deleted.")).toBeInTheDocument();
  expect(repo.remove).toHaveBeenCalledWith(member.id, member.updatedAt);
  expect(
    screen.queryByRole("button", { name: "Actions for Ana Santos" }),
  ).not.toBeInTheDocument();
});
it("exports freshly authorized data respecting visible filters", async () => {
  const repo = mount();
  await screen.findByRole("table", { name: "Members" });
  const user = userEvent.setup();
  await user.type(screen.getByRole("searchbox"), "No matching name");
  await user.click(screen.getByRole("button", { name: "Export" }));
  await user.click(screen.getByRole("menuitem", { name: "Export as CSV" }));
  expect(exportSheet).toHaveBeenCalledWith(
    expect.objectContaining({
      rows: [],
      filename: expect.stringMatching(/^irm-members-/),
    }),
    "csv",
    expect.any(Function),
  );
  expect(repo.list).toHaveBeenCalledTimes(2);
});
it("searches phone/address and honors the group link's initial filter", async () => {
  const repo: MemberRepository = {
    list: vi.fn(async () => [member]),
    save: vi.fn(),
    setStatus: vi.fn(),
  };
  render(
    <MemoryRouter
    >
      <MembersPage source="supabase" repository={repo} initialGroup="YWAP" />
    </MemoryRouter>,
  );
  await screen.findByRole("table", { name: "Members" });
  expect(screen.getByLabelText("Group")).toHaveValue("YWAP");
  const user = userEvent.setup();
  await user.type(screen.getByRole("searchbox"), "091234");
  expect(
    screen.getByRole("button", { name: "Actions for Ana Santos" }),
  ).toBeInTheDocument();
  await user.clear(screen.getByRole("searchbox"));
  await user.type(screen.getByRole("searchbox"), "cupang");
  expect(
    screen.getByRole("button", { name: "Actions for Ana Santos" }),
  ).toBeInTheDocument();
});
it("uses server pages without loading the full directory and resets on filters", async () => {
  const repo: MemberRepository = {
    list: vi.fn(),
    page: vi.fn(async (f) => ({
      rows: [{ ...member, name: `Page ${f.page} member` }],
      total: 21,
      page: f.page,
    })),
    save: vi.fn(),
    setStatus: vi.fn(),
  };
  render(
    <MemoryRouter>
      <MembersPage source="supabase" repository={repo} />
    </MemoryRouter>,
  );
  await screen.findByText("Page 1 member");
  expect(repo.list).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole("button", { name: "Next page" }));
  await screen.findByText("Page 2 member");
  await userEvent.selectOptions(screen.getByLabelText("Group"), "YWAP");
  await screen.findByText("Page 1 member");
  expect(repo.page).toHaveBeenLastCalledWith(
    expect.objectContaining({ group: "YWAP", page: 1, size: 10 }),
  );
});
