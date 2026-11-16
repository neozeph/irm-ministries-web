import { expect, it, vi } from "vitest";
import { render, screen, waitFor, act } from "../../test/render";
import { MemoryRouter, Route, Routes, Link } from "react-router-dom";
import userEvent from "@testing-library/user-event";
import { AdminGuard } from "./AdminGuard";
import { getSupabase } from "../../services/supabase";
vi.mock("../../services/supabase", () => {
  const client = {
    auth: {
      getUser: vi.fn(),
      onAuthStateChange: vi.fn(() => ({
        data: { subscription: { unsubscribe: vi.fn() } },
      })),
    },
    rpc: vi.fn(),
  };
  return { getSupabase: () => client };
});
function mount() {
  render(
    <MemoryRouter
      initialEntries={["/admin"]}
    >
      <Routes>
        <Route element={<AdminGuard />}>
          <Route path="/admin" element={<h1>Private workspace</h1>} />
        </Route>
        <Route path="/admin/login" element={<h1>Login screen</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}
it("redirects missing sessions without rendering the workspace", async () => {
  vi.mocked(getSupabase().auth.getUser).mockResolvedValue({
    data: { user: null },
    error: null,
  } as never);
  mount();
  expect(
    await screen.findByRole("heading", { name: "Login screen" }),
  ).toBeInTheDocument();
  expect(screen.queryByText("Private workspace")).not.toBeInTheDocument();
});
it("denies a valid account without active administrator approval", async () => {
  vi.mocked(getSupabase().auth.getUser).mockResolvedValue({
    data: { user: { id: "test" } },
    error: null,
  } as never);
  vi.mocked(getSupabase().rpc).mockResolvedValue({
    data: [{ profile_id: "test", is_active: false }],
    error: null,
  } as never);
  mount();
  expect(
    await screen.findByRole("heading", { name: "Access denied" }),
  ).toBeInTheDocument();
});
it("admits an active administrator without requesting MFA", async () => {
  vi.mocked(getSupabase().auth.getUser).mockResolvedValue({
    data: { user: { id: "test" } },
    error: null,
  } as never);
  vi.mocked(getSupabase().rpc).mockResolvedValue({
    data: [{ profile_id: "test", is_active: true }],
    error: null,
  } as never);
  mount();
  expect(
    await screen.findByRole("heading", { name: "Private workspace" }),
  ).toBeInTheDocument();
});
it("keeps resolved access through navigation and duplicate sign-in, then handles token expiry", async () => {
  let notify!: Parameters<
    ReturnType<typeof getSupabase>["auth"]["onAuthStateChange"]
  >[0];
  vi.mocked(getSupabase().auth.onAuthStateChange).mockImplementationOnce(
    (cb) => {
      notify = cb;
      return { data: { subscription: { unsubscribe: vi.fn() } } } as never;
    },
  );
  vi.mocked(getSupabase().auth.getUser).mockResolvedValue({
    data: { user: { id: "same-admin" } },
    error: null,
  } as never);
  vi.mocked(getSupabase().rpc).mockResolvedValue({
    data: [{ profile_id: "p", is_active: true }],
    error: null,
  } as never);
  const reads = vi.mocked(getSupabase().auth.getUser).mock.calls.length,
    checks = vi.mocked(getSupabase().rpc).mock.calls.length;
  render(
    <MemoryRouter initialEntries={["/a"]}>
      <Routes>
        <Route element={<AdminGuard />}>
          <Route path="/a" element={<Link to="/b">Open B</Link>} />
          <Route
            path="/b"
            element={
              <label>
                Draft
                <input defaultValue="retained" />
              </label>
            }
          />
        </Route>
        <Route path="/admin/login" element={<h1>Login screen</h1>} />
      </Routes>
    </MemoryRouter>,
  );
  await userEvent.click(await screen.findByRole("link", { name: "Open B" }));
  expect(screen.getByLabelText("Draft")).toHaveValue("retained");
  act(() => notify("SIGNED_IN", { user: { id: "same-admin" } } as never));
  expect(getSupabase().auth.getUser).toHaveBeenCalledTimes(reads + 1);
  expect(getSupabase().rpc).toHaveBeenCalledTimes(checks + 1);
  act(() => notify("TOKEN_REFRESHED", { user: { id: "same-admin" } } as never));
  await waitFor(() =>
    expect(getSupabase().auth.getUser).toHaveBeenCalledTimes(reads + 2),
  );
  expect(screen.getByLabelText("Draft")).toHaveValue("retained");
  vi.mocked(getSupabase().auth.getUser).mockResolvedValue({
    data: { user: null },
    error: null,
  } as never);
  act(() => notify("SIGNED_OUT", null));
  await screen.findByRole("heading", { name: "Login screen" });
});

it("shows a spinner and status while checking access without revealing the workspace",()=>{
 vi.mocked(getSupabase().auth.getUser).mockImplementation(()=>new Promise(()=>{}));
 mount();expect(screen.getByRole("status")).toHaveTextContent("Checking administrator access");
 expect(document.querySelector(".access-check-spinner")).toHaveAttribute("aria-hidden","true");
 expect(screen.queryByText("Private workspace")).not.toBeInTheDocument();
});
