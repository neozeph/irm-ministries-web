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
import { type AccountCommand, type AdminAccount, type UsersRepository } from "./types";
import { useUsers } from "./useUsers";
import { accountStatus, accountRole, visibleAccountStatuses } from "./accountPresentation";
import { ChooseUsername } from "../auth/ChooseUsername";
import toast from "react-hot-toast";

function InviteForm({ busy, onSubmit }: { busy: boolean; onSubmit: (email: string) => Promise<void> }) {
  const { register, handleSubmit, formState: { errors } } = useForm<{ email: string }>();
  return <form noValidate onSubmit={handleSubmit(v => onSubmit(v.email.trim().toLowerCase()))}>
    <fieldset disabled={busy} className="settings-form">
      <TextField label="Invitation email" type="email" {...register("email", { required: "Enter the invitation email.", maxLength: 254, pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "Enter a valid email." } })} error={errors.email?.message}/>
      <p className="field-hint">Recipients get full admin access after completing setup.</p>
      <Button type="submit" loading={busy}>Send invitation</Button>
    </fieldset>
  </form>;
}
const accountLabel = (a: AdminAccount) => a.username ?? `Username not set · ${a.id.slice(0, 8)}`;
const label = (s: string) => s.replace(/_/g, " ");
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
  const [reason, setReason] = useState(""), [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const operator = query.data?.operator === true;
  async function run(c: Omit<AccountCommand, "id">) {
    setError("");
    try {
      const outcome = await command({ ...c, id: crypto.randomUUID() });
      if (!outcome) return;
      if (outcome === "succeeded") toast.success(["invite", "resend", "renew", "reissue"].includes(c.command) ? "Invitation requested. Ask the recipient to check their inbox." : c.command === "delete" ? "Administrator account deleted." : "Changes saved.");
      else setError(outcome === "failed" ? "Request failed. Reload accounts before trying again." : "Do not repeat this request. Ask the System Operator to review it.");
      setInvite(false); setSelected(undefined); setReason("");
    } catch { setError("Unable to confirm this change. Reload accounts before trying again."); }
  }
  function select(account: AdminAccount, action: AccountCommand["command"]) { setSelected({ account, action }); setReason(""); setConfirmation(""); setError(""); }
  return <WorkspacePage connected title="User Management" description="Trusted administrator accounts."
    action="Invite administrator" onAction={() => { setInvite(true); setError(""); }} actionDisabled={!operator || query.isFetching || busy}>
    {error && !invite && !selected && <p role="alert">{error}</p>}
    <Panel title="Administrator accounts" className="users-panel" description={query.data?.operator === false ? "Only the System Operator can manage accounts." : undefined}>
      <TableToolbar label="Account filters">
        <TextField label="Search administrators" maxLength={100} value={search} onChange={e => setSearch(e.target.value)}/>
        <SelectField label="Account status" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>{visibleAccountStatuses.map(s => <option key={s} value={s.toLowerCase()}>{s}</option>)}
        </SelectField>
      </TableToolbar>
      {query.isPending ? <p role="status">Loading administrator accounts…</p> : query.isError ? <div role="alert">Accounts unavailable. Refresh to try again.</div> : !query.data?.rows.length ? <p>No matching administrator accounts.</p> : <>
        <DataTable label="Administrator accounts" headers={["Username", "Role", "Status", "Created", "Updated", "Actions"]}>
          {query.data.rows.map(a => <tr key={a.id}>
            <th scope="row" title={accountLabel(a)}>{accountLabel(a)}<span className="account-mobile-role">{accountRole(a)}</span></th><td className="account-role">{accountRole(a)}</td><td><span className={`demo-status status-${accountStatus(a) === "Active" ? "success" : accountStatus(a) === "Invited" ? "warning" : "neutral"}`}>{accountStatus(a)}</span></td><td>{a.created_at.slice(0, 10)}</td><td>{a.updated_at.slice(0, 10)}</td>
            <td><div className="member-form-actions account-actions">
              {a.is_active ? <Button variant="quiet" disabled={!operator || busy} onClick={() => select(a, "deactivate")}>Deactivate</Button> :
                ["accepted", "deactivated"].includes(a.state) && <Button variant="quiet" disabled={!operator || busy || ["pending", "reconciliation"].includes(a.last_operation ?? "")} onClick={() => select(a, "activate")}>Activate</Button>}
              {a.invitation_id && a.invitation_revision && ["provider_accepted", "pending"].includes(a.state) && <>
                <Button variant="quiet" disabled={!operator || busy || ["pending", "reconciliation"].includes(a.last_operation ?? "")} onClick={() => select(a, "resend")}>Resend</Button>
                <Button variant="quiet" disabled={!operator || busy || ["pending", "reconciliation"].includes(a.last_operation ?? "")} onClick={() => select(a, "cancel")}>Cancel invitation</Button>
              </>}
              {a.invitation_id && a.invitation_revision && a.state === "failed" && a.last_operation === "failed" &&
                <Button variant="quiet" disabled={!operator || busy} onClick={() => select(a, "reissue")}>Reissue invitation</Button>}
              {a.invitation_id && a.invitation_revision && a.state === "expired" &&
                <Button variant="quiet" disabled={!operator || busy || ["pending", "reconciliation"].includes(a.last_operation ?? "")} onClick={() => select(a, "renew")}>Renew invitation</Button>}
              {(a.state === "reconciliation" || a.last_operation === "reconciliation") && <small className="field-hint">Ask the System Operator to review this request.</small>}
              {operator && a.can_delete && <Button variant="quiet" disabled={busy} onClick={() => select(a, "delete")}>Delete account</Button>}
              {!operator && <span className="sr-only">Operator only</span>}
            </div></td>
          </tr>)}
        </DataTable>
        <Pagination page={query.data.page} total={query.data.total} pageSize={10} onPage={setPage} busy={query.isFetching || busy} label="Administrator accounts"/>
      </>}
    </Panel>
    <Panel title="Account help" className="mt-6 account-help">
      <div className="account-help-row">
      <div><h3>Your username</h3><p>Sign in with your username or email.</p></div>
      <ChooseUsername/>
      </div>
      <div className="account-help-row">
        <div><h3>Forgot your password?</h3><p>Send a reset link to your email.</p></div>
        <Link className={buttonClasses("secondary", false, "account-recovery-action")} to="/admin/forgot-password">Password recovery</Link>
      </div>
      <details className="account-access-guide"><summary>How administrator access works</summary>
      <ol className="account-workflow"><li><strong>Invite administrator.</strong> Send an email invitation.</li><li><strong>Set up the account.</strong> Open the email, choose a username and set a password of at least 12 characters.</li><li><strong>Access is ready.</strong> Verified setup activates the account automatically.</li><li><strong>Sign in.</strong> The administrator uses their username or email and password.</li></ol>
      <p>Active admins have full access. Church members do not get logins.</p><p>Resend pending invitations, Renew expired ones, or Reissue after a confirmed delivery failure.</p>
      </details>
    </Panel>
    {invite && <Modal open title="Invite administrator" busy={busy} onClose={() => setInvite(false)}>
      {error && <p role="alert">{error}</p>}<InviteForm busy={busy} onSubmit={email => run({ command: "invite", email })}/>
    </Modal>}
    {selected && <Modal open title={`Confirm ${label(selected.action)}`} busy={busy} onClose={() => setSelected(undefined)}>
      <p>{label(selected.action)}: {accountLabel(selected.account)}?</p>
      {selected.action === "delete" && <>
        <p>Permanently removes this login account. Audit history and church records are kept. This cannot be undone.</p>
        <TextField label="Deletion reason" value={reason} maxLength={500} onChange={e => setReason(e.target.value)}/>
        <TextField label="Type DELETE ACCOUNT to confirm" value={confirmation} onChange={e => setConfirmation(e.target.value)} autoComplete="off"/>
      </>}
      {selected.action === "deactivate" && <><p>Blocks workspace access. Existing sessions and downloaded files are not erased.</p><TextField label="Deactivation reason" value={reason} maxLength={500} onChange={e => setReason(e.target.value)}/></>}
      {selected.action === "reissue" && <><p>Retry delivery to the same recipient after fixing the email issue. They must accept before activation.</p><TextField label="Reissue reason" value={reason} maxLength={500} onChange={e => setReason(e.target.value)}/></>}
      {selected.action === "renew" && <><p>Send a fresh invitation to the same recipient. They must accept before activation.</p><TextField label="Renewal reason" value={reason} maxLength={500} onChange={e => setReason(e.target.value)}/></>}
      {selected.action === "cancel" && <p>Blocks setup and activation. Previously emailed links may still open.</p>}
      {error && <p role="alert">{error}</p>}
      <div className="member-form-actions"><Button variant="quiet" disabled={busy} onClick={() => setSelected(undefined)}>Back</Button>
        <Button variant={selected.action === "delete" ? "destructive" : "primary"} loading={busy} disabled={!operator || (selected.action === "delete" && confirmation !== "DELETE ACCOUNT") || (["deactivate", "reissue", "renew", "delete"].includes(selected.action) && reason.trim().length < 3)} onClick={() => {
          const invitation = ["resend", "cancel", "reissue", "renew"].includes(selected.action);
          void run({ command: selected.action, target: invitation ? selected.account.invitation_id! : selected.account.id,
            ...(selected.action === "delete" ? { confirmation } : {}),
            revision: invitation ? selected.account.invitation_revision! : selected.account.updated_at,
            ...(["deactivate", "reissue", "renew", "delete"].includes(selected.action) ? { reason: reason.trim() } : {}) });
        }}>{selected.action === "delete" ? "Delete account" : "Confirm"}</Button></div>
    </Modal>}
  </WorkspacePage>;
}
