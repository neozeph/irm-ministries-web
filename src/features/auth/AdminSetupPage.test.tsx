import { expect, it, vi } from "vitest";
import { render, screen, waitFor } from "../../test/render";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { AdminSetupPage } from "./AdminSetupPage";
import { getSupabase } from "../../services/supabase";
vi.mock("../../services/supabase", () => {
  const client = {
    rpc: vi.fn(),
    auth: { getUser: vi.fn(), updateUser: vi.fn(), signOut: vi.fn() },
  };
  return { getSupabase: () => client };
});
it("confirms invitation acceptance after password setup and retries acceptance without changing the password twice", async () => {
  vi.mocked(getSupabase().auth.getUser).mockResolvedValue({ data: { user: { id: "demo-auth", email_confirmed_at: "2026-11-10" } }, error: null } as never);
  vi.mocked(getSupabase().auth.updateUser).mockResolvedValue({ error: null } as never);
  vi.mocked(getSupabase().rpc).mockResolvedValueOnce({ data: null, error: {} } as never).mockResolvedValueOnce({ data: true, error: null } as never);
  render(<MemoryRouter><AdminSetupPage/></MemoryRouter>);
  await screen.findByLabelText("New password");
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("New password"), "FictionalTest123!");
  await user.type(screen.getByLabelText("Confirm password"), "FictionalTest123!");
  await user.click(screen.getByRole("button", { name: "Set password" }));
  await screen.findByText(/Password set, but invitation acceptance/);
  expect(getSupabase().auth.updateUser).toHaveBeenCalledTimes(1);
  await user.click(screen.getByRole("button", { name: "Confirm invitation acceptance" }));
  await screen.findByRole("link", { name: "Continue to sign in" });
  expect(getSupabase().auth.updateUser).toHaveBeenCalledTimes(1);
  await waitFor(() => expect(getSupabase().rpc).toHaveBeenLastCalledWith("confirm_admin_invitation", undefined));
});
it("rejects a missing invitation session without offering public signup", async () => {
  vi.mocked(getSupabase().auth.getUser).mockResolvedValue({
    data: { user: null },
    error: null,
  } as never);
  render(
    <MemoryRouter
    >
      <AdminSetupPage />
    </MemoryRouter>,
  );
  expect(
    await screen.findByText(/Open a valid invitation link/),
  ).toBeInTheDocument();
  expect(screen.queryByLabelText("New password")).not.toBeInTheDocument();
});
it("validates confirmation before requesting a password update", async () => {
  vi.mocked(getSupabase().auth.getUser).mockResolvedValue({
    data: { user: { id: "demo-auth", email_confirmed_at: "2026-11-10" } },
    error: null,
  } as never);
  render(
    <MemoryRouter
    >
      <AdminSetupPage />
    </MemoryRouter>,
  );
  await screen.findByLabelText("New password");
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("New password"), "FictionalTest123!");
  await user.type(
    screen.getByLabelText("Confirm password"),
    "DifferentTest123!",
  );
  await user.click(screen.getByRole("button", { name: "Set password" }));
  expect(screen.getByText("Passwords must match.")).toBeInTheDocument();
  expect(getSupabase().auth.updateUser).not.toHaveBeenCalled();
});
