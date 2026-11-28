import { expect, it, vi } from "vitest";
import { render, screen } from "../../test/render";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { Login } from "../../pages/Login";
import { getSupabase } from "../../services/supabase";
import { setLogoutStatus, logoutStatus } from '../../services/localLogout';
vi.mock("../../services/supabase", () => {
  const client = { auth: { signInWithPassword: vi.fn(), setSession: vi.fn() }, functions: { invoke: vi.fn() } };
  return { getSupabase: () => client };
});
function mount() {
  render(
    <MemoryRouter
      initialEntries={["/admin/login"]}
    >
      <Routes>
        <Route path="/admin/login" element={<Login />} />
        <Route path="/admin" element={<h1>Workspace destination</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}
it("signs in with a username through the private resolver and installs the provider session", async () => {
  vi.mocked(getSupabase().functions.invoke).mockResolvedValue({ data: { access_token: "test-access", refresh_token: "test-refresh" }, error: null } as never);
  vi.mocked(getSupabase().auth.setSession).mockResolvedValue({ data: { user: { id: "test" } }, error: null } as never);
  mount();
  await userEvent.type(screen.getByLabelText("Username or email"), "Ana.Santos");
  await userEvent.type(screen.getByLabelText("Password"), "FictionalOnly123!");
  await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
  await screen.findByRole("heading", { name: "Workspace destination" });
  expect(getSupabase().functions.invoke).toHaveBeenCalledWith("username-login", { body: { username: "ana.santos", password: "FictionalOnly123!" } });
  expect(getSupabase().auth.setSession).toHaveBeenCalledWith({ access_token: "test-access", refresh_token: "test-refresh" });
});
it("submits email/password and navigates without an MFA challenge", async () => {
  setLogoutStatus('failed');
  vi.mocked(getSupabase().auth.signInWithPassword).mockResolvedValue({
    data: { user: { id: "test" }, session: {} },
    error: null,
  } as never);
  mount();
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Username or email"), "demo@example.com");
  await user.type(screen.getByLabelText("Password"), "FictionalOnly123!");
  await user.click(screen.getByRole("button", { name: "Sign in" }));
  expect(
    await screen.findByRole("heading", { name: "Workspace destination" }),
  ).toBeInTheDocument();
  expect(getSupabase().auth.signInWithPassword).toHaveBeenCalledWith({
    email: "demo@example.com",
    password: "FictionalOnly123!",
  });
  expect(logoutStatus()).toBeNull();
});
it("keeps an invalid login on the sign-in screen with a generic error", async () => {
  vi.mocked(getSupabase().auth.signInWithPassword).mockResolvedValue({
    data: { user: null, session: null },
    error: { message: "invalid" },
  } as never);
  mount();
  await userEvent.type(
    screen.getByLabelText("Username or email"),
    "demo@example.com",
  );
  await userEvent.type(screen.getByLabelText("Password"), "wrong");
  await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
  expect(await screen.findByText(/Unable to sign in/)).toBeInTheDocument();
  expect(screen.getByLabelText("Password")).toHaveValue("");
});

it("reveals and hides a password without submitting or changing it", async () => {
 mount();
 const input = screen.getByLabelText("Password");
 await userEvent.type(input, "FictionalOnly123!");
 await userEvent.click(screen.getByRole("button", { name: "Show password" }));
 expect(input).toHaveAttribute("type", "text");
 expect(input).toHaveValue("FictionalOnly123!");
 expect(screen.getByRole("button", { name: "Hide password" })).toHaveAttribute("aria-pressed", "true");
 await userEvent.click(screen.getByRole("button", { name: "Hide password" }));
 expect(input).toHaveAttribute("type", "password");
 expect(input).toHaveValue("FictionalOnly123!");
});
