import { expect, it, vi } from "vitest";
import { MemoryRouter, Outlet, useLocation } from "react-router-dom";
import userEvent from "@testing-library/user-event";
import { render, screen, within } from "./test/render";
import App from "./App";

// Route wiring only: authorization and real attendance behavior have separate suites.
vi.mock("./features/auth/AdminGuard", () => ({ AdminGuard: () => <Outlet /> }));
vi.mock("./layouts/AdminLayout", () => ({ AdminLayout: () => <Outlet /> }));
vi.mock("./pages/AdminAttendance", () => ({
  AdminAttendance: () => <h1>Administrator services route</h1>,
}));
vi.mock("./pages/AdminServiceAttendance", () => ({
  AdminServiceAttendance: () => <h1>Administrator roster route</h1>,
}));
vi.mock("./pages/Users", () => ({ Users: () => <h1>Administrator accounts route</h1> }));

function Location() {
  return <output aria-label="Current route">{useLocation().pathname}</output>;
}
function mount(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
      <Location />
    </MemoryRouter>,
  );
}

it("keeps public content and desktop/mobile navigation without a check-in entry", async () => {
  const user = userEvent.setup();
  const { container } = mount("/");
  expect(document.title).toBe("IRM Ministries Cupang | Cupang, Pandi, Bulacan");
  expect(document.querySelector('meta[name="robots"]')).toHaveAttribute("content", "index, follow");
  expect(screen.getByRole("heading", { name: "We Look Forward to Welcoming You!" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Worship schedule" })).toHaveAttribute("href", "#worship");
  expect(within(screen.getByRole("navigation", { name: "Main navigation" })).getByRole("link", { name: "Visit Us" })).toHaveAttribute("href", "#visit");
  await user.click(screen.getByRole("button", { name: "Menu" }));
  const mobile = screen.getByRole("navigation", { name: "Mobile navigation" });
  expect(within(mobile).getByRole("link", { name: "Worship" })).toHaveAttribute("href", "#worship");
  expect(screen.queryByRole("link", { name: /check.?in/i })).not.toBeInTheDocument();
  expect(container.querySelector('a[href="/attendance"]')).toBeNull();
  await user.click(within(mobile).getByRole("link", { name: "Visit Us" }));
  expect(screen.getByRole("button", { name: "Menu" })).toHaveAttribute("aria-expanded", "false");
});

it("redirects the removed public attendance URL to the homepage", async () => {
  mount("/attendance");
  expect(await screen.findByLabelText("Current route")).toHaveTextContent(/^\/$/);
  expect(screen.getByRole("heading", { name: "We Look Forward to Welcoming You!" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /check.?in/i })).not.toBeInTheDocument();
});

it.each([
  ["/admin/attendance", "Administrator services route"],
  ["/admin/attendance/test-service", "Administrator roster route"],
  ["/admin/users", "Administrator accounts route"],
])("retains the private attendance route %s", async (path, heading) => {
  mount(path);
  expect(await screen.findByRole("heading", { name: heading })).toBeInTheDocument();
  expect(document.querySelector('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
  expect(screen.getByLabelText("Current route")).toHaveTextContent(path);
});
