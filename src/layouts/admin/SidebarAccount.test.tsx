import { expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import userEvent from "@testing-library/user-event";
import { render, screen, waitFor } from "../../test/render";
import { SidebarAccount } from "./SidebarAccount";
import { AdminSidebar } from "./AdminSidebar";
type RpcResult = { data: string | boolean | null; error: { message: string } | null };
const rpc = vi.fn(async (name: string): Promise<RpcResult> => ({ data: name === "get_my_admin_profile" ? "voltaire" : false, error: null })),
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
  expect(await screen.findByLabelText("Administrator: voltaire")).toHaveTextContent(
    "V",
  );
  rerender(tree(true));
  expect(screen.getByText("voltaire").closest(".sr-only")).not.toBeNull();
  await user.click(screen.getByRole("button", { name: "Sign out" }));
  await screen.findByText("Signed out");
  await waitFor(() => expect(signOut).toHaveBeenCalledWith({ scope: "local" }));
});

it.each([[true,"System Operator"],[false,"Administrator"]])("shows the server-verified sidebar role %s",async(operator,label)=>{
 rpc.mockImplementation(async(name:string)=>({data:name==="get_my_admin_profile"?"admin-test":operator,error:null}));
 render(<MemoryRouter><SidebarAccount collapsed={false}/></MemoryRouter>);
 expect(await screen.findByLabelText(label+": admin-test")).toBeVisible();
});
it("does not guess the role when verification fails",async()=>{
 rpc.mockResolvedValue({data:null,error:{message:"offline"}});
 render(<MemoryRouter><SidebarAccount collapsed={false}/></MemoryRouter>);
 expect(await screen.findByText("Role unavailable")).toBeVisible();
});
