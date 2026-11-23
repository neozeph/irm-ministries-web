import { beforeEach, expect, it } from "vitest";
import { render, screen, within } from "../../test/render";
import userEvent from "@testing-library/user-event";
import { MembersPage } from "./MembersPage";
import { resetDemoMembers, readDemoMembers } from "../../test/fixtures/members.store";
import { demoMembersRepository } from "../../test/fixtures/membersRepository";
beforeEach(() => resetDemoMembers());
async function openAdd() {
  const user = userEvent.setup();
  await screen.findByRole("button", { name: "View Demo Ana Santos" });
  await user.click(screen.getByRole("button", { name: "Add member" }));
  return user;
}
it("validates then creates a member, reveals it, and retains it after remount", async () => {
  const view = render(<MembersPage source="demo" repository={demoMembersRepository} />);
  const user = await openAdd();
  const form = screen.getByRole("form", { name: "Add demonstration member" });
  expect(within(form).getByLabelText("Full name")).toHaveFocus();
  await user.click(within(form).getByRole("button", { name: "Save member" }));
  expect(
    within(form).getByText("Enter a name between 2 and 100 characters."),
  ).toBeInTheDocument();
  expect(
    within(form).getByText("Choose an approved group."),
  ).toBeInTheDocument();
  await user.type(
    within(form).getByLabelText("Full name"),
    "  Demo   New Person  ",
  );
  await user.selectOptions(within(form).getByLabelText("Group"), "YWAP");
  await user.click(within(form).getByRole("button", { name: "Save member" }));
  expect(
    await screen.findByRole("button", { name: "View Demo New Person" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("region", { name: "Member details" }),
  ).toHaveTextContent("YWAP");
  expect(readDemoMembers()).toHaveLength(11);
  view.unmount();
  render(<MembersPage source="demo" repository={demoMembersRepository} />);
  await user.click(await screen.findByRole("button", { name: "Next page" }));
  expect(
    await screen.findByRole("button", { name: "View Demo New Person" }),
  ).toBeInTheDocument();
});
it("edits and preserves ID, then archives and restores through filtered lists", async () => {
  const user = userEvent.setup();
  render(<MembersPage source="demo" repository={demoMembersRepository} />);
  await user.click(
    await screen.findByRole("button", { name: "View Demo Ana Santos" }),
  );
  await user.click(screen.getByRole("button", { name: "Edit member" }));
  const form = screen.getByRole("form", { name: "Edit demonstration member" });
  const name = within(form).getByLabelText("Full name");
  await user.clear(name);
  await user.type(name, "Demo Ana Updated");
  await user.click(within(form).getByRole("button", { name: "Save member" }));
  expect(
    screen.getByRole("region", { name: "Member details" }),
  ).toHaveTextContent("DEMO-M01");
  await user.selectOptions(
    screen.getByLabelText("Membership status"),
    "active",
  );
  await user.click(screen.getByRole("button", { name: "Archive member" }));
  expect(
    screen.queryByRole("button", { name: "View Demo Ana Updated" }),
  ).not.toBeInTheDocument();
  await user.selectOptions(
    screen.getByLabelText("Membership status"),
    "archived",
  );
  expect(
    screen.getByRole("button", { name: "View Demo Ana Updated" }),
  ).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Restore member" }));
  expect(
    screen.queryByRole("button", { name: "View Demo Ana Updated" }),
  ).not.toBeInTheDocument();
  expect(
    readDemoMembers().find((m) => m.id === "DEMO-M01")?.status,
  ).toBe("active");
});
it("cancel and Escape discard a draft without changing the directory", async () => {
  render(<MembersPage source="demo" repository={demoMembersRepository} />);
  const user = await openAdd();
  await user.type(screen.getByLabelText("Full name"), "Discard this draft");
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.queryByRole("form")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Add member" })).toHaveFocus();
  await user.click(screen.getByRole("button", { name: "Add member" }));
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("form")).not.toBeInTheDocument();
  expect(readDemoMembers()).toHaveLength(10);
});
