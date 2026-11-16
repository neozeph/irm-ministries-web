import { ExportDropdown } from "../ui/ExportDropdown";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "../test/render";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AdminLayout } from "./AdminLayout";
import { WorkspacePage } from "../components/workspace/WorkspacePage";

let compact = false;
beforeEach(() => {
  compact = false;
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      matches: compact,
      media: "",
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
  document.body.style.overflow = "";
});
function mount() {
  return render(
    <MemoryRouter
      initialEntries={["/admin/members"]}
    >
      <Routes>
        <Route path="/admin" element={<AdminLayout />}>
          <Route path="members" element={<h1>Members screen</h1>} />
          <Route path="attendance" element={<h1>Attendance screen</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}
describe("admin shell", () => {
  it("shows the feature heading in content and removes the fixed header", () => {
    render(
      <MemoryRouter
        initialEntries={["/admin/members"]}
      >
        <Routes>
          <Route path="/admin" element={<AdminLayout />}>
            <Route
              path="members"
              element={
                <WorkspacePage
                  title="Members"
                  description="Directory description"
                >
                  <p>Directory content</p>
                </WorkspacePage>
              }
            />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getAllByRole("heading", { name: "Members" })).toHaveLength(1);
    expect(screen.queryByRole("banner")).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("main")).getByRole("heading", {
        name: "Members",
      }),
    ).toBeInTheDocument();
  });
  it("collapses labels but preserves named icon links, active route and main layout state", async () => {
    const user = userEvent.setup();
    mount();
    await user.click(screen.getByRole("button", { name: "Collapse sidebar" }));
    expect(screen.getByTestId("admin-shell")).toHaveAttribute(
      "data-collapsed",
      "true",
    );
    const members = screen.getByRole("link", { name: "Members" });
    expect(members).toHaveAttribute("aria-current", "page");
    expect(within(members).getByText("Members")).toHaveClass("sr-only");
    expect(members.querySelector("svg")).not.toBeNull();
    await user.click(screen.getByRole("button", { name: "Expand sidebar" }));
    expect(within(members).getByText("Members")).not.toHaveClass("sr-only");
  });
  it("opens a compact drawer, traps focus, closes on Escape and restores scrolling/focus", async () => {
    compact = true;
    const user = userEvent.setup();
    mount();
    const toggle = screen.getByRole("button", { name: "Open navigation" });
    await user.click(toggle);
    const dialog = screen.getByRole("dialog", { name: "Workspace navigation" });
    const close = within(dialog).getByRole("button", {
      name: "Close navigation",
    });
    expect(close).toHaveFocus();
    expect(document.body.style.overflow).toBe("hidden");
    await user.tab({ shift: true });
    expect(
      within(dialog).getByRole("button", { name: "Sign out" }),
    ).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(toggle).toHaveFocus();
    expect(document.body.style.overflow).toBe("");
  });
  it("dismisses the drawer after route navigation", async () => {
    compact = true;
    const user = userEvent.setup();
    mount();
    await user.click(screen.getByRole("button", { name: "Open navigation" }));
    await user.click(
      within(screen.getByRole("dialog")).getByRole("link", {
        name: "Attendance",
      }),
    );
    expect(
      screen.getByRole("heading", { name: "Attendance screen" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

it("collects mobile exports beside navigation without duplicating inline controls",async()=>{
 compact=true;const run=vi.fn(async()=>{});
 render(<MemoryRouter initialEntries={["/admin/reports"]}><Routes><Route path="/admin" element={<AdminLayout/>}><Route path="reports" element={<><h1>Reports</h1><ExportDropdown label="Giving" onExport={run}/><ExportDropdown label="Members" onExport={run}/></>}/></Route></Routes></MemoryRouter>);
 const top=await screen.findByRole("button",{name:"Export"});
 expect(top.closest(".mobile-admin-toolbar")).toContainElement(screen.getByRole("button",{name:"Open navigation"}));
 expect(screen.queryByRole("button",{name:"Giving"})).not.toBeInTheDocument();
 await userEvent.click(top);await userEvent.click(screen.getByRole("button",{name:"Giving"}));
 await userEvent.click(screen.getByRole("menuitem",{name:"Export as CSV"}));
 expect(run).toHaveBeenCalledWith("csv",expect.any(Function));
});
