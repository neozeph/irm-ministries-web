import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { WorkspacePage } from "../../components/workspace/WorkspacePage";
import { Panel } from "../../ui/Panel";
import { Modal } from "../../ui/Modal";
import { Button, buttonClasses } from "../../ui/Button";
import { TextField } from "../../ui/TextField";
import { SelectField } from "../../ui/SelectField";
import { TableToolbar } from "../../ui/TableToolbar";
import { DataTable } from "../../ui/DataTable";
import { Pagination } from "../../ui/Pagination";
import { usersRepository } from "../../services/apiUsers";
import { accountStates, type AccountCommand, type AdminAccount, type UsersRepository } from "./types";
import { useUsers } from "./useUsers";
import { ChooseUsername } from "../auth/ChooseUsername";

function InviteForm({ busy, onSubmit }: { busy: boolean; onSubmit: (name: string, email: string) => Promise<void> }) {
  const { register, handleSubmit, formState: { errors } } = useForm<{ name: string; email: string }>();
  return <form noValidate onSubmit={handleSubmit(v => onSubmit(v.name.trim(), v.email.trim().toLowerCase()))}>
    <fieldset disabled={busy} className="settings-form">
      <TextField label="Display name" {...register("name", { validate: v => v.trim().length >= 2 || "Enter at least two characters.", maxLength: { value: 100, message: "Use up to 100 characters." } })} error={errors.name?.message}/>
      <TextField label="Invitation email" type="email" {...register("email", { required: "Enter the invitation email.", maxLength: 254, pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "Enter a valid email." } })} error={errors.email?.message}/>
      <p className="field-hint">The invitation does not activate an account. Confirm acceptance before a separate activation.</p>
      <Button type="submit" loading={busy}>Send invitation</Button>
    </fieldset>
  </form>;
}
const stateLabels: Record<string, string> = { provider_accepted: "Awaiting acceptance", accepted: "Awaiting activation", reconciliation: "Needs review", pending: "Invitation processing" };
const label = (s: string) => stateLabels[s] ?? s.replace(/_/g, " ");
export function UsersPage({ repository = usersRepository }: { repository?: UsersRepository }) {
  const [search, setSearch] = useState(""), [status, setStatus] = useState(""), [page, setPage] = useState(1);
  const [querySearch, setQuerySearch] = useState("");
  useEffect(() => {
    if (search === querySearch) return;
    const timer = setTimeout(() => {
      setQuerySearch(search);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search, querySearch]);
  const { query, command, busy } = useUsers(repository, { search: querySearch, status, page });
  const [invite, setInvite] = useState(false), [selected, setSelected] = useState<{ account: AdminAccount; action: AccountCommand["command"] }>();
  const [reason, setReason] = useState(""), [error, setError] = useState(""), [message, setMessage] = useState("");
  const operator = query.data?.operator === true;
  async function run(c: Omit<AccountCommand, "id">) {
    setError(""); setMessage("");
    try {
      const outcome = await command({ ...c, id: crypto.randomUUID() });
      if (!outcome) return;
      setMessage(outcome === "succeeded" ? "Account operation confirmed. Invitation requests do not confirm email delivery." : outcome === "failed" ? "Provider rejected the operation. Reload before trying again." : "Reconciliation required. Do not repeat this request; ask the System Operator to inspect its recorded outcome.");
      setInvite(false); setSelected(undefined); setReason("");
    } catch { setError("Operation could not be confirmed or was denied. Reload accounts and check the current state before retrying."); }
  }
  function select(account: AdminAccount, action: AccountCommand["command"]) { setSelected({ account, action }); setReason(""); setError(""); }
  return <WorkspacePage connected title="User Management" description="Trusted administrator accounts."
    action="Invite administrator" onAction={() => { setInvite(true); setError(""); }} actionDisabled={!operator || query.isFetching || busy}>
    <p className="field-hint">Only the System Operator can manage accounts. All active accounts have full existing administrator access. Email addresses are not shown in the account list.</p>
    {message && <p role="status">{message}</p>}
    {error && !invite && !selected && <p role="alert">{error}</p>}
    <Panel title="Administrator accounts" className="users-panel">
      <TableToolbar label="Account filters">
        <TextField label="Search display name" maxLength={100} value={search} onChange={e => setSearch(e.target.value)}/>
        <SelectField label="Account status" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>{accountStates.map(s => <option key={s} value={s}>{label(s)}</option>)}
        </SelectField>
      </TableToolbar>
      {query.isPending ? <p role="status">Loading administrator accounts…</p> : query.isError ? <div role="alert">Administrator accounts unavailable. Refresh the page to reload accounts.</div> : !query.data?.rows.length ? <p>No matching administrator accounts.</p> : <>
        <DataTable label="Administrator accounts" headers={["Display name", "Status", "Created", "Updated", "Actions"]}>
          {query.data.rows.map(a => <tr key={a.id}>
            <th scope="row">{a.display_name}</th><td>{label(a.state)}{a.last_operation && <small className="field-hint"> Last operation: {a.last_operation}</small>}</td><td>{a.created_at.slice(0, 10)}</td><td>{a.updated_at.slice(0, 10)}</td>
            <td><details className="account-actions"><summary aria-label={`Manage ${a.display_name}`}>Manage</summary>
              <dl className="account-dates"><dt>Created</dt><dd>{a.created_at.slice(0, 10)}</dd><dt>Updated</dt><dd>{a.updated_at.slice(0, 10)}</dd></dl>
              <div className="member-form-actions">
              {a.is_active ? <Button variant="quiet" disabled={!operator || busy} onClick={() => select(a, "deactivate")}>Deactivate</Button> :
                ["accepted", "deactivated"].includes(a.state) && <Button variant="quiet" disabled={!operator || busy} onClick={() => select(a, "activate")}>Activate</Button>}
              {a.invitation_id && a.invitation_revision && ["provider_accepted", "pending"].includes(a.state) && <>
                <Button variant="quiet" disabled={!operator || busy || ["pending", "reconciliation"].includes(a.last_operation ?? "")} onClick={() => select(a, "resend")}>Resend</Button>
                <Button variant="quiet" disabled={!operator || busy || ["pending", "reconciliation"].includes(a.last_operation ?? "")} onClick={() => select(a, "cancel")}>Cancel invitation</Button>
              </>}
              {a.invitation_id && a.invitation_revision && a.state === "failed" && a.last_operation === "failed" &&
                <Button variant="quiet" disabled={!operator || busy} onClick={() => select(a, "reissue")}>Reissue invitation</Button>}
              {a.invitation_id && a.invitation_revision && a.state === "expired" &&
                <Button variant="quiet" disabled={!operator || busy || ["pending", "reconciliation"].includes(a.last_operation ?? "")} onClick={() => select(a, "renew")}>Renew invitation</Button>}
              {!operator && <span className="field-hint">Operator only</span>}
            </div></details></td>
          </tr>)}
        </DataTable>
        <Pagination page={query.data.page} total={query.data.total} pageSize={10} onPage={setPage} busy={query.isFetching || busy} label="Administrator accounts"/>
      </>}
    </Panel>
    <Panel title="Account help" className="mt-6"
      action={<Link className={buttonClasses("secondary")} to="/admin/forgot-password">Password recovery</Link>}>
      <ChooseUsername/>
      <ol className="account-workflow"><li>The System Operator sends an invitation using a name and email address.</li><li>The recipient opens the email and sets a password of at least 12 characters.</li><li>Once acceptance is confirmed, the System Operator selects Manage, then Activate.</li><li>The administrator can now sign in. Every active administrator has full workspace access.</li></ol><p>Members are church records. Adding a member does not create a login.</p><p>Use Resend for a pending invitation, Renew for an expired invitation, or Reissue after a confirmed email provider rejection. An invitation request does not confirm email delivery.</p><p>Reset your password by email.</p>
    </Panel>
    {invite && <Modal open title="Invite administrator" busy={busy} onClose={() => setInvite(false)}>
      {error && <p role="alert">{error}</p>}<InviteForm busy={busy} onSubmit={(name, email) => run({ command: "invite", name, email })}/>
    </Modal>}
    {selected && <Modal open title={`Confirm ${label(selected.action)}`} busy={busy} onClose={() => setSelected(undefined)}>
      <p>{label(selected.action)}: {selected.account.display_name}?</p>
      {selected.action === "deactivate" && <><p>New database requests will be denied. Existing provider sessions and downloaded data are not erased. Self-deactivation is blocked pending separate approval.</p><TextField label="Deactivation reason" value={reason} maxLength={500} onChange={e => setReason(e.target.value)}/></>}
      {selected.action === "reissue" && <><p>Send a new attempt to the original recipient after a confirmed provider rejection. Previous attempts stay recorded. The new invitation expires after the configured invitation window and does not activate the account. Confirm the delivery issue is resolved first.</p><TextField label="Reissue reason" value={reason} maxLength={500} onChange={e => setReason(e.target.value)}/></>}
      {selected.action === "renew" && <><p>Send a fresh invitation to the original recipient with a new expiry window. Renewal requires an expired invitation and its unconfirmed, inactive account. It does not activate the account. Confirm the recipient is ready to complete setup.</p><TextField label="Renewal reason" value={reason} maxLength={500} onChange={e => setReason(e.target.value)}/></>}
      {selected.action === "cancel" && <p>This blocks application acceptance and activation; it does not revoke an already emailed provider link.</p>}
      {error && <p role="alert">{error}</p>}
      <div className="member-form-actions"><Button variant="quiet" disabled={busy} onClick={() => setSelected(undefined)}>Back</Button>
        <Button loading={busy} disabled={!operator || (["deactivate", "reissue", "renew"].includes(selected.action) && reason.trim().length < 3)} onClick={() => {
          const invitation = ["resend", "cancel", "reissue", "renew"].includes(selected.action);
          void run({ command: selected.action, target: invitation ? selected.account.invitation_id! : selected.account.id,
            revision: invitation ? selected.account.invitation_revision! : selected.account.updated_at,
            ...(["deactivate", "reissue", "renew"].includes(selected.action) ? { reason: reason.trim() } : {}) });
        }}>Confirm</Button></div>
    </Modal>}
  </WorkspacePage>;
}
