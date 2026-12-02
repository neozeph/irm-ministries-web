import { expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { act, fireEvent, render, screen, waitFor, within } from "../../test/render";
import { useQueryClient } from "@tanstack/react-query";
import { clearPrivateCache } from "../../services/queryClient";
import userEvent from "@testing-library/user-event";
import { UsersPage } from "./UsersPage";
import type { AccountPage, UsersRepository } from "./types";
const account = { is_system_operator: false, id: "11111111-1111-4111-8111-111111111111", username: "Test Admin", is_active: true, state: "active" as const,
  invitation_id: null, invitation_revision: null, created_at: "2026-11-01T00:00:00Z", updated_at: "2026-11-01T00:00:00Z" };
function repository(operator = true): UsersRepository {
  return { list: vi.fn(async () => ({ rows: [account], total: 11, page: 1, operator })), command: vi.fn(async () => "succeeded" as const) };
}
function mount(repo: UsersRepository) { return render(<MemoryRouter><UsersPage repository={repo}/></MemoryRouter>); }
it("uses three simple statuses and exposes the next account action directly", async () => {
  const repo = repository();
  vi.mocked(repo.list).mockResolvedValue({ rows: [account, { ...account, id: 'accepted', username: 'Invited Admin', is_active: false, state: 'accepted' }, { ...account, id: 'off', username: 'Inactive Admin', is_active: false, state: 'deactivated' }], total: 3, page: 1, operator: true });
  mount(repo);
  await screen.findByText('Test Admin');
  expect(screen.queryAllByText('Manage', { exact: true })).toHaveLength(0);
  const options = within(screen.getByLabelText('Account status')).getAllByRole('option').map(option => option.textContent);
  expect(options).toEqual(['All statuses', 'Active', 'Inactive', 'Invited']);
  expect(within(screen.getByRole('row', { name: /Test Admin/ })).getByRole('button', { name: 'Deactivate' })).toBeVisible();
  expect(within(screen.getByRole('row', { name: /Invited Admin/ })).getByRole('button', { name: 'Activate' })).toBeVisible();
  expect(within(screen.getByRole('row', { name: /Inactive Admin/ })).getByRole('button', { name: 'Activate' })).toBeVisible();
});
it("renders loading followed by approved fields and keeps ordinary administrators read-only", async () => {
  const repo = repository(false); mount(repo);
  expect(screen.getByRole("status")).toHaveTextContent("Loading administrator accounts");
  await screen.findByText("Test Admin");
  expect(screen.getByRole("button", { name: "Invite administrator" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Deactivate" })).toBeDisabled();
  expect(within(screen.getByRole("region", { name: "Account help" })).getByRole("link", { name: "Password recovery" })).toHaveAttribute("href", "/admin/forgot-password");
});
it("shows a useful load error without a retry button", async () => {
  const repo = repository(); vi.mocked(repo.list).mockRejectedValue(new Error("offline"));
  mount(repo); expect(await screen.findByRole("alert")).toHaveTextContent("Refresh to try again.");
  expect(screen.queryByRole("button", { name: "Retry" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Invite administrator" })).toBeDisabled();
});
it("sends search/status/page filters to the server", async () => {
  const repo = repository(); mount(repo); await screen.findByText("Test Admin");
  await userEvent.click(screen.getByRole("button", { name: "Next page" }));
  await waitFor(() => expect(repo.list).toHaveBeenLastCalledWith({ search: "", status: "", page: 2 }));
  await userEvent.type(screen.getByLabelText("Search administrators"), "Test");
  await userEvent.selectOptions(screen.getByLabelText("Account status"), "inactive");
  await waitFor(() => expect(repo.list).toHaveBeenLastCalledWith({ search: "Test", status: "inactive", page: 1 }));
});
it("validates invitation and submits only email and an idempotency UUID", async () => {
  const repo = repository(); mount(repo); await screen.findByText("Test Admin");
  await userEvent.click(screen.getByRole("button", { name: "Invite administrator" }));
  const dialog = screen.getByRole("dialog", { name: "Invite administrator" });
  await userEvent.click(within(dialog).getByRole("button", { name: "Send invitation" }));
  expect(repo.command).not.toHaveBeenCalled();
  expect(screen.queryByLabelText("Display name")).not.toBeInTheDocument();
  await userEvent.type(screen.getByLabelText("Invitation email"), "new@example.test");
  await userEvent.click(within(dialog).getByRole("button", { name: "Send invitation" }));
  await waitFor(() => expect(repo.command).toHaveBeenCalledWith({ id: expect.any(String), command: "invite", email: "new@example.test" }));
  expect(await screen.findByText(/Invitation requested|Changes saved/)).toBeInTheDocument();
  expect(screen.getByText(/Invitation requested|Changes saved/).closest('p')).toBeNull();
  expect(document.querySelector('.app-toast')).toBeInTheDocument();
});
it("requires confirmation and reason, preserves revision and supports keyboard cancellation", async () => {
  const repo = repository(); mount(repo); await screen.findByText("Test Admin");
  await userEvent.click(screen.getByRole("button", { name: "Deactivate" }));
  expect(screen.getByRole("button", { name: "Confirm" })).toBeDisabled();
  await userEvent.keyboard("{Escape}"); expect(repo.command).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole("button", { name: "Deactivate" }));
  await userEvent.type(screen.getByLabelText("Deactivation reason"), "Approved removal");
  await userEvent.click(screen.getByRole("button", { name: "Confirm" }));
  await waitFor(() => expect(repo.command).toHaveBeenCalledWith({ id: expect.any(String), command: "deactivate", target: account.id, revision: account.updated_at, reason: "Approved removal" }));
});
it("uses invitation revision for resend and shows reconciliation honestly", async () => {
  const repo = repository(); vi.mocked(repo.list).mockResolvedValue({ rows: [{ ...account, is_active: false, state: "provider_accepted", invitation_id: account.id, invitation_revision: "2026-11-02T00:00:00Z" }], total: 1, page: 1, operator: true });
  vi.mocked(repo.command).mockResolvedValue("reconciliation"); mount(repo); await screen.findByText("Test Admin");
  await userEvent.click(screen.getByRole("button", { name: "Resend" })); await userEvent.click(screen.getByRole("button", { name: "Confirm" }));
  await screen.findByText(/Do not repeat this request/);
  expect(repo.command).toHaveBeenCalledWith(expect.objectContaining({ command: "resend", revision: "2026-11-02T00:00:00Z" }));
});
it("keeps failed commands visible without automatic retries", async () => {
  const repo = repository(); vi.mocked(repo.command).mockRejectedValue(new Error("not allowed")); mount(repo); await screen.findByText("Test Admin");
  await userEvent.click(screen.getByRole("button", { name: "Deactivate" })); await userEvent.type(screen.getByLabelText("Deactivation reason"), "Test reason"); await userEvent.click(screen.getByRole("button", { name: "Confirm" }));
  await screen.findByRole("alert"); expect(repo.command).toHaveBeenCalledTimes(1); expect(screen.getByRole("dialog")).toBeInTheDocument();
});
it("suppresses late account success after the private session cache is cleared", async () => {
  const repo = repository();
  let complete!: (result: "succeeded") => void;
  vi.mocked(repo.command).mockImplementation(() => new Promise(resolve => { complete = resolve; }));
  function ClearSession() {
    const client = useQueryClient();
    return <button onClick={() => clearPrivateCache(client)}>Clear private session</button>;
  }
  render(<MemoryRouter><UsersPage repository={repo}/><ClearSession/></MemoryRouter>);
  await screen.findByText("Test Admin");
  await userEvent.click(screen.getByRole("button", { name: "Deactivate" }));
  await userEvent.type(screen.getByLabelText("Deactivation reason"), "Test removal");
  await userEvent.click(screen.getByRole("button", { name: "Confirm" }));
  await waitFor(() => expect(repo.command).toHaveBeenCalledTimes(1));
  await userEvent.click(screen.getByRole("button", { name: "Clear private session" }));
  await act(async () => { complete("succeeded"); });
  expect(screen.queryByText(/Invitation requested|Changes saved/)).not.toBeInTheDocument();
});

it('requires a reason and invitation revision for explicit failed-invitation reissue',async()=>{
 const repo=repository();vi.mocked(repo.list).mockResolvedValue({rows:[{...account,is_active:false,state:'failed',invitation_id:account.id,invitation_revision:'2026-11-15T00:00:00Z',last_operation:'failed'}],total:1,page:1,operator:true});
 mount(repo);await screen.findByText("Test Admin");await userEvent.click(screen.getByRole('button',{name:'Reissue invitation'}));
 expect(screen.getByRole('button',{name:'Confirm'})).toBeDisabled();
 await userEvent.type(screen.getByLabelText('Reissue reason'),'Mail service recovered');
 await userEvent.click(screen.getByRole('button',{name:'Confirm'}));
 await waitFor(()=>expect(repo.command).toHaveBeenCalledWith({id:expect.any(String),command:'reissue',target:account.id,revision:'2026-11-15T00:00:00Z',reason:'Mail service recovered'}));
});
it('keeps failed-invitation reissue disabled for ordinary administrators',async()=>{
 const repo=repository(false);vi.mocked(repo.list).mockResolvedValue({rows:[{...account,is_active:false,state:'failed',invitation_id:account.id,invitation_revision:account.updated_at,last_operation:'failed'}],total:1,page:1,operator:false});
 mount(repo);await screen.findByText("Test Admin");expect(screen.getByRole('button',{name:'Reissue invitation'})).toBeDisabled();expect(repo.command).not.toHaveBeenCalled();
});

it('010 batches fast account typing and resets page only with the committed query',async()=>{
 const repo=repository(false);vi.mocked(repo.list).mockImplementation(async filters=>({rows:[account],total:24,page:filters.page,operator:false}));
 mount(repo);await screen.findByText("Test Admin");
 await userEvent.click(screen.getByRole('button',{name:'Next page'}));
 await waitFor(()=>expect(repo.list).toHaveBeenLastCalledWith({search:'',status:'',page:2}));
 const input=screen.getByLabelText('Search administrators');await userEvent.type(input,'Alex');
 expect(input).toHaveValue('Alex');expect(input).toHaveFocus();
 await waitFor(()=>expect(repo.list).toHaveBeenLastCalledWith({search:'Alex',status:'',page:1}));
 expect(vi.mocked(repo.list).mock.calls.map(call=>call[0])).toEqual([
  {search:'',status:'',page:1},{search:'',status:'',page:2},{search:'Alex',status:'',page:1}
 ]);
 expect(screen.getByRole('button',{name:'Invite administrator'})).toBeDisabled();expect(repo.command).not.toHaveBeenCalled();
});

it('010 cancels a pending search timer when the account page unmounts',async()=>{
 const repo=repository();const view=mount(repo);await screen.findByText("Test Admin");
 vi.useFakeTimers();
 try{
  fireEvent.change(screen.getByLabelText('Search administrators'),{target:{value:'Alex'}});
  view.unmount();await act(async()=>{await vi.advanceTimersByTimeAsync(300);});
  expect(repo.list).toHaveBeenCalledTimes(1);expect(repo.command).not.toHaveBeenCalled();
 }finally{vi.useRealTimers();}
});

it("shows role separately from account status",async()=>{
 const repo=repository();vi.mocked(repo.list).mockResolvedValue({rows:[{...account,is_system_operator:true}],total:1,page:1,operator:true});
 mount(repo);const row=await screen.findByRole("row",{name:/Test Admin/});
 expect(within(row).getAllByText("System Operator",{exact:true})[1]).toBeVisible();
 expect(within(row).getByText("Active",{exact:true})).toBeVisible();
 expect(screen.getByRole("columnheader",{name:"Role"})).toBeVisible();
});

it("requires an operator, deletion reason and exact typed confirmation",async()=>{
 const repo=repository();vi.mocked(repo.list).mockResolvedValue({rows:[{...account,is_active:false,state:'deactivated',can_delete:true}],total:1,page:1,operator:true});
 mount(repo);await userEvent.click(await screen.findByRole('button',{name:'Delete account'}));
 const dialog=screen.getByRole('dialog',{name:'Confirm delete'});
 const confirm=within(dialog).getByRole('button',{name:'Delete account'});expect(confirm).toBeDisabled();
 await userEvent.type(screen.getByLabelText('Deletion reason'),'Remove test account');
 await userEvent.type(screen.getByLabelText('Type DELETE ACCOUNT to confirm'),'DELETE ACCOUNT');
 expect(confirm).toBeEnabled();await userEvent.click(confirm);
 await waitFor(()=>expect(repo.command).toHaveBeenCalledWith(expect.objectContaining({command:'delete',target:account.id,revision:account.updated_at,reason:'Remove test account',confirmation:'DELETE ACCOUNT'})));
 expect(await screen.findByText('Administrator account deleted.')).toBeInTheDocument();
});
it("does not offer deletion to ordinary administrators",async()=>{
 const repo=repository(false);vi.mocked(repo.list).mockResolvedValue({rows:[{...account,is_active:false,can_delete:true}],total:1,page:1,operator:false});
 mount(repo);await screen.findByText('Test Admin');expect(screen.queryByRole('button',{name:'Delete account'})).not.toBeInTheDocument();
});
