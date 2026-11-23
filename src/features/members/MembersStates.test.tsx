import { expect, it, vi } from "vitest";
import { render, screen } from "../../test/render";
import userEvent from "@testing-library/user-event";
import { MembersPage } from "./MembersPage";
import { demoMembersRepository } from "../../test/fixtures/membersRepository";
it("shows a loading state while data is pending", () => {
  const repository = { ...demoMembersRepository, list: () => new Promise<never>(() => {}) };
  render(<MembersPage repository={repository} />);
  expect(screen.getByRole("status")).toHaveTextContent(
    "Loading members",
  );
});
it("recovers from a repository error without exposing implementation details", async () => {
  const repository = {
    ...demoMembersRepository,
    list: vi.fn().mockRejectedValueOnce(new Error("sensitive diagnostic")).mockResolvedValueOnce([]),
  };
  render(<MembersPage repository={repository} />);
  expect(
    await screen.findByText("Members could not be loaded. Your access or connection may have changed."),
  ).toBeInTheDocument();
  expect(screen.queryByText("sensitive diagnostic")).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Retry" }));
  expect(
    await screen.findByRole("heading", { name: "No members match" }),
  ).toBeInTheDocument();
});
