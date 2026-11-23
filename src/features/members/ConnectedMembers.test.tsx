import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { render, screen, within } from "../../test/render";
import userEvent from "@testing-library/user-event";
import { MembersPage } from "./MembersPage";
import type { Member } from "./types";
import type { MemberRepository } from "./data/repository.types";
it("defaults an injected repository to the connected member workspace", async () => {
  const member: Member = {
    id: "11111111-1111-4111-8111-111111111111",
    name: "Test Connected Member",
    category: "YWAP",
    status: "active",
    addedOn: "2026-01-01",
  };
  const repository: MemberRepository = {
    list: async () => [member],
    save: async () => member,
    setStatus: async () => member,
  };
  render(<MemoryRouter><MembersPage repository={repository} /></MemoryRouter>);
  expect(await screen.findByRole("table", { name: "Members" })).toHaveTextContent(member.name);
  expect(screen.getByRole("button", { name: "Actions for Test Connected Member" })).toBeInTheDocument();
  expect(screen.queryByText(/Changes stay in memory/)).not.toBeInTheDocument();
});

it("waits for acknowledgement and preserves the draft after a failed save", async () => {
  let fail: (error: Error) => void = () => {};
  const repository: MemberRepository = {
    list: vi.fn(async () => []),
    save: vi.fn(
      () =>
        new Promise<Member>((_resolve, reject) => {
          fail = reject;
        }),
    ),
    setStatus: vi.fn(),
  };
  render(
    <MemoryRouter
    >
      <MembersPage source="supabase" repository={repository} />
    </MemoryRouter>,
  );
  const user = userEvent.setup();
  await screen.findByRole("heading", { name: "No members match" });
  await user.click(screen.getByRole("button", { name: "Add member" }));
  const dialog = screen.getByRole("dialog", { name: "Add member" });
  const form = screen.getByRole("form", { name: "Add member" });
  await user.type(within(form).getByLabelText("Full name"), "Test Member");
  await user.selectOptions(within(form).getByLabelText("Group"), "YWAP");
  await user.click(within(form).getByRole("button", { name: "Save member" }));
  expect(
    within(form).getByRole("button", { name: "Please wait..." }),
  ).toBeDisabled();
  expect(within(form).getByRole("button", { name: "Cancel" })).toBeDisabled();
  expect(
    within(dialog).getByRole("button", { name: "Close dialog" }),
  ).toBeDisabled();
  await user.keyboard("{Escape}");
  expect(
    screen.getByRole("dialog", { name: "Add member" }),
  ).toBeInTheDocument();
  fail(new Error("sensitive backend diagnostic"));
  expect(
    await within(dialog).findByText(/Reload before retrying/),
  ).toBeInTheDocument();
  expect(within(form).getByLabelText("Full name")).toHaveValue("Test Member");
  expect(
    screen.queryByText("sensitive backend diagnostic"),
  ).not.toBeInTheDocument();
});

it("shows only an acknowledged database row after save", async () => {
  const saved: Member = {
    id: "11111111-1111-4111-8111-111111111111",
    name: "Test Saved",
    category: "YWAP",
    status: "active",
    addedOn: "2026-01-01",
    updatedAt: "2026-01-01T00:00:00Z",
  };
  const repository: MemberRepository = {
    list: vi.fn(async () => []),
    save: vi.fn(async () => saved),
    setStatus: vi.fn(),
  };
  render(
    <MemoryRouter
    >
      <MembersPage source="supabase" repository={repository} />
    </MemoryRouter>,
  );
  await screen.findByRole("heading", { name: "No members match" });
  await userEvent.click(screen.getByRole("button", { name: "Add member" }));
  const form = screen.getByRole("form", { name: "Add member" });
  await userEvent.type(within(form).getByLabelText("Full name"), "Test Saved");
  await userEvent.selectOptions(within(form).getByLabelText("Group"), "YWAP");
  await userEvent.click(
    within(form).getByRole("button", { name: "Save member" }),
  );
  expect(
    await screen.findByText("Member saved to Supabase."),
  ).toBeInTheDocument();
  expect(screen.getByRole("table", { name: "Members" })).toHaveTextContent(
    saved.name,
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Actions for Test Saved" }),
  );
  await userEvent.click(screen.getByRole("menuitem", { name: "View" }));
  expect(await screen.findByRole("dialog", { name: "Member details" })).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", {name:"Close dialog"}));
  expect(screen.queryByRole("form")).not.toBeInTheDocument();
});
