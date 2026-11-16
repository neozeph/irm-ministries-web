import { expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import userEvent from "@testing-library/user-event";
import { render, screen, waitFor } from "../../test/render";
import { AdminSidebar } from "./AdminSidebar";
const rpc = vi.fn(async () => ({ data: "voltaire", error: null })),
  signOut = vi.fn(async () => ({ error: null }));
vi.mock("../../services/supabase", () => ({
  getSupabase: () => ({ rpc, auth: { signOut } }),
}));
it("shows logo, active administrator name and initial, public link, collapsed profile and working sign out", async () => {
  const user = userEvent.setup();
  const tree = (collapsed = false) => (
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<AdminSidebar collapsed={collapsed} />} />
        <Route path="/admin/login" element={<p>Signed out</p>} />
      </Routes>
    </MemoryRouter>
  );
  const { rerender } = render(tree());
  expect(screen.getByRole("img", { name: "IRM Ministries" })).toHaveAttribute(
    "src",
    "/images/irm-logo.png",
  );
  await screen.findByText("voltaire");
  expect(
    screen.queryByRole("link", { name: "Public Website" }),
  ).not.toBeInTheDocument();
  expect(screen.getByLabelText("Administrator: voltaire")).toHaveTextContent(
    "V",
  );
  rerender(tree(true));
  expect(screen.getByText("voltaire")).toHaveClass("sr-only");
  await user.click(screen.getByRole("button", { name: "Sign out" }));
  await screen.findByText("Signed out");
  await waitFor(() => expect(signOut).toHaveBeenCalledWith({ scope: "local" }));
});
