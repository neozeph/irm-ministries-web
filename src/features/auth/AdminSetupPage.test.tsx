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
it("lets the invited admin choose a normalized username after password setup and acceptance", async () => {
  vi.mocked(getSupabase().auth.getUser).mockResolvedValue({ data: { user: { id: "test", email_confirmed_at: "2026-11-28" } }, error: null } as never);
  vi.mocked(getSupabase().auth.updateUser).mockResolvedValue({ error: null } as never);
  vi.mocked(getSupabase().rpc).mockResolvedValueOnce({ data: true, error: null } as never).mockResolvedValueOnce({ data: "ana.santos", error: null } as never);
  render(<MemoryRouter><AdminSetupPage/></MemoryRouter>);
  await userEvent.type(await screen.findByLabelText("Username (optional)"), "Ana.Santos");
  await userEvent.type(screen.getByLabelText("New password"), "FictionalOnly123!");
  await userEvent.type(screen.getByLabelText("Confirm password"), "FictionalOnly123!");
  await userEvent.click(screen.getByRole("button", { name: "Set password" }));
  await screen.findByRole("link", { name: "Continue to sign in" });
  expect(getSupabase().rpc).toHaveBeenLastCalledWith("set_my_admin_username", { p_username: "ana.santos" });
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

async function setupForm() {
 vi.mocked(getSupabase().auth.getUser).mockResolvedValue({data:{user:{id:'fictional-setup',email_confirmed_at:'2026-11-16'}},error:null} as never);
 render(<MemoryRouter><AdminSetupPage/></MemoryRouter>);
 await screen.findByLabelText('New password');
}
it('offers independent accessible password visibility controls and a length hint',async()=>{
 await setupForm();const user=userEvent.setup();
 expect(screen.getByLabelText('New password')).toHaveAccessibleDescription(/12 characters/);
 expect(screen.queryByText(/Authenticator setup/)).not.toBeInTheDocument();
 await user.type(screen.getByLabelText('New password'),'FictionalSecret123!');
 await user.click(screen.getByRole('button',{name:'Show new password'}));
 expect(screen.getByLabelText('New password')).toHaveAttribute('type','text');
 expect(screen.getByLabelText('Confirm password')).toHaveAttribute('type','password');
 await user.click(screen.getByRole('button',{name:'Hide new password'}));
 expect(screen.getByLabelText('New password')).toHaveAttribute('type','password');
 await user.click(screen.getByRole('button',{name:'Show confirmation password'}));
 expect(screen.getByLabelText('Confirm password')).toHaveAttribute('type','text');
 expect(getSupabase().auth.updateUser).not.toHaveBeenCalled();
});
it('announces a match only for matching passwords of at least twelve characters',async()=>{
 await setupForm();const user=userEvent.setup();
 await user.type(screen.getByLabelText('New password'),'short');await user.type(screen.getByLabelText('Confirm password'),'short');
 expect(screen.queryByText('Passwords match.')).not.toBeInTheDocument();
 await user.clear(screen.getByLabelText('New password'));await user.clear(screen.getByLabelText('Confirm password'));
 await user.type(screen.getByLabelText('New password'),'FictionalSecret123!');await user.type(screen.getByLabelText('Confirm password'),'FictionalSecret123!');
 expect(screen.getByRole('status')).toHaveTextContent('Passwords match.');
 await user.type(screen.getByLabelText('Confirm password'),'x');expect(screen.queryByText('Passwords match.')).not.toBeInTheDocument();
});
it.each([['same_password','Choose a password different from your current password.'],['weak_password','Choose a stronger password']])('explains provider %s without exposing provider details',async(code,message)=>{
 await setupForm();vi.mocked(getSupabase().auth.updateUser).mockResolvedValue({error:{code,message:'sensitive provider response'}} as never);
 const user=userEvent.setup();await user.type(screen.getByLabelText('New password'),'FictionalSecret123!');await user.type(screen.getByLabelText('Confirm password'),'FictionalSecret123!');await user.click(screen.getByRole('button',{name:'Set password'}));
 expect(await screen.findByText(new RegExp(message))).toBeInTheDocument();expect(screen.queryByText('sensitive provider response')).not.toBeInTheDocument();
 expect(getSupabase().rpc).not.toHaveBeenCalled();
});

it('explains an expired invitation session without a misleading password reset instruction',async()=>{
 await setupForm();vi.mocked(getSupabase().auth.updateUser).mockResolvedValue({error:{code:'session_expired',status:401}} as never);
 const user=userEvent.setup();await user.type(screen.getByLabelText('New password'),'FictionalSecret123!');await user.type(screen.getByLabelText('Confirm password'),'FictionalSecret123!');await user.click(screen.getByRole('button',{name:'Set password'}));
 expect(await screen.findByText('Your invitation session has expired. Open the latest invitation or ask the System Operator for help.')).toBeInTheDocument();expect(getSupabase().rpc).not.toHaveBeenCalled();
});

it.each(['/admin/setup#error=access_denied&error_code=otp_expired','/admin/setup?error=access_denied'])('does not reuse a retained session after a failed invitation callback: %s',async url=>{
 window.history.replaceState(null,'',url);
 try {
  vi.mocked(getSupabase().auth.getUser).mockResolvedValue({data:{user:{id:'retained-session',email_confirmed_at:'2026-11-16'}},error:null} as never);
  render(<MemoryRouter><AdminSetupPage/></MemoryRouter>);
  expect(await screen.findByText('This invitation link has expired or could not be verified. Ask the System Operator for help.')).toBeInTheDocument();
  expect(screen.queryByLabelText('New password')).not.toBeInTheDocument();expect(getSupabase().auth.getUser).not.toHaveBeenCalled();expect(getSupabase().auth.updateUser).not.toHaveBeenCalled();
 } finally { window.history.replaceState(null,'','/'); }
});
