import { getSupabase } from "./supabase";
import { accountStates, type AccountPage, type UsersRepository } from "../features/users/types";

// Local forward-migration contract only. Do not claim generated hosted schema parity.
type PendingRpc = (name: "list_admin_accounts" | "confirm_admin_invitation", args?: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;
const rpc = (name: Parameters<PendingRpc>[0], args?: Record<string, unknown>) =>
  (getSupabase().rpc as unknown as PendingRpc)(name, args);
export async function confirmAdminInvitation() {
  const r = await rpc("confirm_admin_invitation");
  if (r.error || r.data !== true) throw new Error("Account setup could not be confirmed. Reopen setup to retry; access was not confirmed.");
}
export async function chooseAdminUsername(username: string) {
  const client = getSupabase();
  const call = client.rpc.bind(client) as unknown as (name: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;
  const result = await call("set_my_admin_username", { p_username: username.trim().toLowerCase() });
  if (result.error || result.data !== username.trim().toLowerCase()) throw new Error("Username unavailable or setup could not be confirmed.");
}
export const usersRepository: UsersRepository = {
  async list(f) {
    const r = await rpc("list_admin_accounts", { p_search: f.search, p_status: ["inactive", "invited"].includes(f.status) ? `group:${f.status}` : f.status, p_page: f.page, p_size: 10 });
    const p = r.data as AccountPage | null;
    if (r.error || !p || !Array.isArray(p.rows) || !Number.isInteger(p.total) || p.total < 0 || !Number.isInteger(p.page) || p.page < 1 || typeof p.operator !== "boolean" ||
      p.rows.some(a => !a || typeof a.id !== "string" || !(a.username === null || typeof a.username === "string") || typeof a.is_active !== "boolean" ||
        !accountStates.includes(a.state) || typeof a.created_at !== "string" || typeof a.updated_at !== "string" ||
        !(a.invitation_id === null || typeof a.invitation_id === "string") || !(a.invitation_revision === null || typeof a.invitation_revision === "string") ||
        !(a.last_operation == null || ["pending", "succeeded", "failed", "reconciliation"].includes(a.last_operation))))
      throw new Error("Administrator accounts unavailable. Verify the reviewed User Management migration before retrying.");
    if (p.rows.some(a => (a.is_system_operator !== undefined && typeof a.is_system_operator !== "boolean") || (a.can_delete !== undefined && typeof a.can_delete !== "boolean"))) throw new Error("Administrator roles unavailable.");
    // Explicit allowlist: even an unexpected server field cannot enter the view/cache.
    return { total: p.total, page: p.page, operator: p.operator, rows: p.rows.map(a => ({ ...(typeof a.can_delete === "boolean" ? { can_delete: a.can_delete } : {}), ...(typeof a.is_system_operator === "boolean" ? { is_system_operator: a.is_system_operator } : {}), id: a.id, username: a.username, is_active: a.is_active,
      state: a.state, invitation_id: a.invitation_id, invitation_revision: a.invitation_revision, last_operation: a.last_operation ?? null, created_at: a.created_at, updated_at: a.updated_at })) };
  },
  async command(c) {
    const r = await getSupabase().functions.invoke("user-management", { body: c });
    if (r.error || !["succeeded", "failed", "reconciliation"].includes(r.data?.status))
      throw new Error("Operation could not be confirmed. Reload accounts before retrying; do not submit another invitation blindly.");
    return r.data.status;
  },
};
