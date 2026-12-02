import { createHandler, ProviderRejected } from "./handler.ts";

// No SDK dependency or browser credential. Deno runtime supplies fetch and secrets.
const required = (name: string) => {
  const value = Deno.env.get(name)?.trim();
  if (!value) throw new Error(`Missing server configuration: ${name}`);
  return value;
};
const url = required("SUPABASE_URL"), key = required("SUPABASE_SERVICE_ROLE_KEY"),
  publicKey = required("SUPABASE_ANON_KEY"), origin = required("USER_MANAGEMENT_ORIGIN"),
  redirect = required("USER_MANAGEMENT_INVITE_REDIRECT"),
  lifetime = Number(required("USER_MANAGEMENT_INVITE_LIFETIME_SECONDS")),
  cooldown = Number(required("USER_MANAGEMENT_RESEND_COOLDOWN_SECONDS"));
const destination = new URL(redirect), allowedOrigin = new URL(origin);
if (allowedOrigin.origin !== origin || destination.origin !== origin || destination.pathname !== "/admin/setup" || destination.search || destination.hash ||
    (destination.protocol !== "https:" && !(destination.protocol === "http:" && ["127.0.0.1", "localhost"].includes(destination.hostname))) ||
    !Number.isInteger(lifetime) || lifetime < 60 || lifetime > 604800 || !Number.isInteger(cooldown) || cooldown < 60 || cooldown > 86400) throw new Error("Invalid server invitation configuration");

async function rpc(name: string, body: object, token = key) {
  const r = await fetch(`${url}/rest/v1/rpc/${name}`, { method: "POST", headers: { apikey: token === key ? key : publicKey, Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error("Database operation unavailable");
  const text = await r.text();
  return text ? JSON.parse(text) : null;
}
Deno.serve(createHandler({
  origin,
  async verify(token) {
    const r = await fetch(`${url}/auth/v1/user`, { headers: { apikey: publicKey, Authorization: `Bearer ${token}` } });
    if (!r.ok) return null;
    const user = await r.json();
    return typeof user.id === "string" ? { id: user.id } : null;
  },
  async access(token) {
    const [rows, operator] = await Promise.all([rpc("get_admin_access", {}, token), rpc("user_management_access", {}, token)]);
    return { active: rows?.length === 1 && rows[0].is_active === true, operator: operator === true };
  },
  begin(actor, c) {
    if (c.command === "delete") return rpc("begin_admin_deletion", { p_actor: actor, p_id: c.id, p_target: c.target, p_revision: c.revision, p_reason: c.reason, p_confirmation: c.confirmation });
    return rpc("begin_admin_command", { p_actor: actor, p_id: c.id, p_command: c.command, p_target: c.target ?? null, p_revision: c.revision ?? null,
      p_name: c.command === "invite" ? "Administrator" : null, p_email: c.email ?? null, p_reason: c.reason ?? null, p_lifetime_seconds: lifetime, p_cooldown_seconds: cooldown });
  },
  async invite(email) {
    const r = await fetch(`${url}/auth/v1/invite?redirect_to=${encodeURIComponent(redirect)}`, { method: "POST", headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
    if (!r.ok) {
      if (r.status >= 400 && r.status < 500 && r.status !== 408) {
        // Never persist or log raw provider messages, addresses or tokens.
        let code: unknown;
        try { code = (await r.json()).code; } catch { /* Fall back to a fixed category. */ }
        const category = r.status === 429 || code === "over_email_send_rate_limit" ? "rate_limited" :
          code === "email_address_invalid" ? "invalid_email" : "provider_rejected";
        throw new ProviderRejected("Provider rejected invitation", category);
      }
      throw new Error("Provider request unavailable");
    }
    const user = await r.json();
    if (typeof user.id !== "string") throw new Error("Provider result unavailable");
    return { id: user.id };
  },
  async deleteUser(id) {
    const r = await fetch(`${url}/auth/v1/admin/users/${encodeURIComponent(id)}`, {
      method: "DELETE", headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ should_soft_delete: false }),
    });
    if (r.ok || r.status === 404) return;
    if (r.status >= 400 && r.status < 500 && r.status !== 408) throw new ProviderRejected("Provider rejected account deletion");
    throw new Error("Account deletion could not be confirmed");
  },
  async finishDeletion(actor, id, outcome) { await rpc("finish_admin_deletion", { p_actor: actor, p_id: id, p_outcome: outcome }); },
  async finish(actor, id, outcome, userId, errorCode) { await rpc("finish_admin_invitation", { p_actor: actor, p_id: id, p_outcome: outcome, p_auth_user_id: userId ?? null, ...(errorCode ? { p_error_code: errorCode } : {}) }); },
}));
