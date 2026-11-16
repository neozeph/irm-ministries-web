import { expect, it, vi } from "vitest";
import { render, screen } from "../../test/render";
import userEvent from "@testing-library/user-event";
import { MembersPage } from "./MembersPage";
import { loadMembers } from "./data/members.repository";
vi.mock("./data/members.repository", () => ({ loadMembers: vi.fn() }));
it("shows a loading state while data is pending", () => {
  vi.mocked(loadMembers).mockImplementation(() => new Promise(() => {}));
  render(<MembersPage />);
  expect(screen.getByRole("status")).toHaveTextContent(
    "Loading demonstration records",
  );
});
it("recovers from a repository error without exposing implementation details", async () => {
  vi.mocked(loadMembers)
    .mockRejectedValueOnce(new Error("sensitive diagnostic"))
    .mockResolvedValueOnce([]);
  render(<MembersPage />);
  expect(
    await screen.findByText("Demonstration records could not be loaded."),
  ).toBeInTheDocument();
  expect(screen.queryByText("sensitive diagnostic")).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Retry" }));
  expect(
    await screen.findByRole("heading", { name: "No members match" }),
  ).toBeInTheDocument();
});
