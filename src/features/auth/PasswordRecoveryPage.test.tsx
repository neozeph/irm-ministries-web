import { beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import userEvent from "@testing-library/user-event";
import { render, screen } from "../../test/render";
import { PasswordRecoveryPage } from "./PasswordRecoveryPage";
import { getSupabase } from "../../services/supabase";

vi.mock("../../services/supabase", () => {
  const client = {
    auth: {
      resetPasswordForEmail: vi.fn(),
      getUser: vi.fn(),
      updateUser: vi.fn(),
      signOut: vi.fn(),
      onAuthStateChange: vi.fn(() => ({
        data: { subscription: { unsubscribe: vi.fn() } },
      })),
    },
  };
  return { getSupabase: () => client };
});
const auth = getSupabase().auth;
beforeEach(() => {
  vi.mocked(auth.getUser).mockResolvedValue({
    data: { user: { id: "test" } },
    error: null,
  } as never);
  vi.mocked(auth.resetPasswordForEmail).mockResolvedValue({
    data: {},
    error: null,
  });
  vi.mocked(auth.updateUser).mockResolvedValue({
    data: { user: { id: "test" } },
    error: null,
  } as never);
  vi.mocked(auth.signOut).mockResolvedValue({ error: null });
});
function mount(mode: "request" | "reset") {
  return render(
    <MemoryRouter
    >
      <PasswordRecoveryPage mode={mode} />
    </MemoryRouter>,
  );
}
it("updates matching feedback when either password changes without submitting", async () => {
  mount("reset");
  const password = await screen.findByLabelText("New password");
  const confirmation = screen.getByLabelText("Confirm password");
  await userEvent.type(password, "FictionalOnly123!");
  expect(screen.queryByText("Passwords don’t match.")).not.toBeInTheDocument();
  await userEvent.type(confirmation, "Different123!");
  expect(screen.getByText("Passwords don’t match.")).toBeVisible();
  await userEvent.clear(confirmation);
  await userEvent.type(confirmation, "FictionalOnly123!");
  expect(screen.getByText("Passwords match.")).toBeVisible();
  await userEvent.type(password, "x");
  expect(screen.getByText("Passwords don’t match.")).toBeVisible();
  expect(auth.updateUser).not.toHaveBeenCalled();
});
it("independently reveals reset passwords without changing or submitting them", async () => {
  mount("reset");
  const password = await screen.findByLabelText("New password");
  const confirmation = screen.getByLabelText("Confirm password");
  await userEvent.type(password, "FictionalOnly123!");
  await userEvent.type(confirmation, "FictionalOnly123!");
  await userEvent.click(screen.getByRole("button", { name: "Show new password" }));
  expect(password).toHaveAttribute("type", "text");
  expect(confirmation).toHaveAttribute("type", "password");
  await userEvent.click(screen.getByRole("button", { name: "Show confirm password" }));
  expect(confirmation).toHaveAttribute("type", "text");
  await userEvent.click(screen.getByRole("button", { name: "Hide new password" }));
  expect(password).toHaveAttribute("type", "password");
  expect(password).toHaveValue("FictionalOnly123!");
  expect(confirmation).toHaveValue("FictionalOnly123!");
  expect(auth.updateUser).not.toHaveBeenCalled();
});
it("requests recovery with a fixed same-origin redirect and neutral confirmation", async () => {
  mount("request");
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Email address"), "demo@example.com");
  await user.click(screen.getByRole("button", { name: "Send reset link" }));
  expect(await screen.findByText(/If an account exists/)).toBeInTheDocument();
  expect(auth.resetPasswordForEmail).toHaveBeenCalledWith("demo@example.com", {
    redirectTo: new URL("/admin/reset-password", window.location.origin).href,
  });
  expect(screen.queryByLabelText("Email address")).not.toBeInTheDocument();
});
it("validates email locally and keeps request failures generic", async () => {
  mount("request");
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Send reset link" }));
  expect(await screen.findByText("Email is required.")).toBeInTheDocument();
  expect(auth.resetPasswordForEmail).not.toHaveBeenCalled();
  vi.mocked(auth.resetPasswordForEmail).mockResolvedValue({
    error: { message: "private backend detail" },
  } as never);
  await user.type(screen.getByLabelText("Email address"), "demo@example.com");
  await user.click(screen.getByRole("button", { name: "Send reset link" }));
  expect(
    await screen.findByText(/Unable to request a reset email/),
  ).toBeInTheDocument();
  expect(screen.queryByText(/private backend detail/)).not.toBeInTheDocument();
});
it("blocks expired or missing sessions without rendering password inputs", async () => {
  vi.mocked(auth.getUser).mockResolvedValue({
    data: { user: null },
    error: null,
  } as never);
  mount("reset");
  expect(
    await screen.findByText(/unavailable or has expired/),
  ).toBeInTheDocument();
  expect(screen.queryByLabelText("New password")).not.toBeInTheDocument();
  expect(auth.updateUser).not.toHaveBeenCalled();
});
async function fillPasswords(
  password = "LongNewPassword123!",
  confirmation = password,
) {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText("New password"), password);
  await user.type(screen.getByLabelText("Confirm password"), confirmation);
  await user.click(screen.getByRole("button", { name: "Update password" }));
}
it("requires matching passwords of at least twelve characters", async () => {
  mount("reset");
  await fillPasswords("short", "different");
  expect(
    await screen.findByText("Use at least 12 characters."),
  ).toBeInTheDocument();
  expect(screen.getByText("Passwords must match.")).toBeInTheDocument();
  expect(auth.updateUser).not.toHaveBeenCalled();
});
it("updates the password, removes inputs, and ends the local session", async () => {
  mount("reset");
  await fillPasswords();
  expect(
    await screen.findByText(/Your password has been updated/),
  ).toBeInTheDocument();
  expect(auth.updateUser).toHaveBeenCalledWith({
    password: "LongNewPassword123!",
  });
  expect(auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  expect(
    await screen.findByRole("link", { name: "Back to sign in" }),
  ).toBeInTheDocument();
  expect(screen.queryByLabelText("New password")).not.toBeInTheDocument();
});
it("rechecks the session at submit and does not write after expiry", async () => {
  mount("reset");
  await screen.findByLabelText("New password");
  vi.mocked(auth.getUser).mockResolvedValue({
    data: { user: null },
    error: null,
  } as never);
  await fillPasswords();
  expect(
    await screen.findByText(/Your reset session has expired/),
  ).toBeInTheDocument();
  expect(auth.updateUser).not.toHaveBeenCalled();
  expect(auth.signOut).not.toHaveBeenCalled();
});

it("explains legacy enrollment without offering authenticator setup or verification", async () => {
  vi.mocked(auth.updateUser).mockResolvedValueOnce({
    error: { code: "insufficient_aal", status: 401 },
  } as never);
  mount("reset");
  await fillPasswords();
  expect(await screen.findByText(/legacy security factor/)).toBeInTheDocument();
  expect(screen.queryByLabelText("Authenticator code")).not.toBeInTheDocument();
  expect(auth.signOut).not.toHaveBeenCalled();
});

it("routes unauthorized session errors to a new reset link instead of repeated password attempts", async () => {
  vi.mocked(auth.updateUser).mockResolvedValueOnce({
    error: { code: "session_not_found", status: 401 },
  } as never);
  mount("reset");
  await fillPasswords();
  expect(
    await screen.findByRole("link", { name: "Request a new reset link" }),
  ).toBeInTheDocument();
  expect(screen.queryByLabelText("New password")).not.toBeInTheDocument();
  expect(screen.queryByLabelText("Authenticator code")).not.toBeInTheDocument();
});

it("shows the same-password error without classifying it as a missing session", async () => {
  vi.mocked(auth.updateUser).mockResolvedValueOnce({
    error: { code: "same_password", status: 422 },
  } as never);
  mount("reset");
  await fillPasswords();
  expect(
    await screen.findByText(/different from your current password/),
  ).toBeInTheDocument();
  expect(screen.getByLabelText("New password")).toBeInTheDocument();
  expect(auth.signOut).not.toHaveBeenCalled();
});
it("preserves confirmed success and retries sign-out without changing the password again", async () => {
  vi.mocked(auth.signOut).mockResolvedValueOnce({
    error: { message: "network" },
  } as never);
  mount("reset");
  await fillPasswords();
  expect(
    await screen.findByText(/password changed, but sign-out failed/),
  ).toBeInTheDocument();
  expect(
    screen.getByText(/Your password has been updated/),
  ).toBeInTheDocument();
  await userEvent.click(
    screen.getByRole("button", { name: "Sign out to finish" }),
  );
  expect(
    await screen.findByRole("link", { name: "Back to sign in" }),
  ).toBeInTheDocument();
  expect(auth.updateUser).toHaveBeenCalledTimes(1);
  expect(auth.signOut).toHaveBeenCalledTimes(2);
});
