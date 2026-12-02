export interface Command {
  id: string;
  command: "invite" | "reissue" | "renew" | "resend" | "cancel" | "activate" | "deactivate" | "delete";
  target?: string;
  revision?: string;
  name?: string;
  email?: string;
  reason?: string;
  confirmation?: string;
}
export interface Dependencies {
  origin: string;
  verify(token: string): Promise<{ id: string } | null>;
  access(token: string): Promise<{ active: boolean; operator: boolean }>;
  begin(actor: string, command: Command): Promise<{ execute: boolean; status: string; email?: string; auth_user_id?: string }>;
  deleteUser?(id: string): Promise<void>;
  finishDeletion?(actor: string, id: string, outcome: "succeeded" | "failed" | "reconciliation"): Promise<void>;
  invite(email: string): Promise<{ id: string }>;
  finish(actor: string, id: string, outcome: "succeeded" | "failed" | "reconciliation", userId?: string, errorCode?: ProviderErrorCode): Promise<void>;
}
export type ProviderErrorCode = "rate_limited" | "invalid_email" | "provider_rejected";
export class ProviderRejected extends Error {
  constructor(message: string, readonly code?: ProviderErrorCode) { super(message); }
}
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function parseCommand(value: unknown): Command {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid command");
  const v = value as Record<string, unknown>;
  if (Object.keys(v).some(k => !["id", "command", "target", "revision", "name", "email", "reason", "confirmation"].includes(k)) ||
      typeof v.id !== "string" || !uuid.test(v.id) ||
      !["invite", "reissue", "renew", "resend", "cancel", "activate", "deactivate", "delete"].includes(String(v.command))) throw new Error("Invalid command");
  if (v.command === "delete" ? v.confirmation !== "DELETE ACCOUNT" : v.confirmation !== undefined) throw new Error("Invalid deletion confirmation");
  if (v.command === "invite") {
    if ((v.name !== undefined && (typeof v.name !== "string" || v.name.trim() !== v.name || v.name.length < 2 || v.name.length > 100)) ||
        typeof v.email !== "string" || v.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email) ||
        v.target !== undefined || v.revision !== undefined || v.reason !== undefined) throw new Error("Invalid invitation");
    return { id: v.id, command: "invite", ...(typeof v.name === "string" ? { name: v.name } : {}), email: v.email.toLowerCase() };
  }
  if (typeof v.target !== "string" || !uuid.test(v.target) || typeof v.revision !== "string" || !Number.isFinite(Date.parse(v.revision)) ||
      v.name !== undefined || v.email !== undefined ||
      (!["deactivate", "reissue", "renew", "delete"].includes(String(v.command)) && v.reason !== undefined) ||
      (["deactivate", "reissue", "renew", "delete"].includes(String(v.command)) && (typeof v.reason !== "string" || v.reason.trim().length < 3 || v.reason.length > 500))) throw new Error("Invalid account change");
  return v as unknown as Command;
}

export function createHandler(deps: Dependencies) {
  return async (request: Request): Promise<Response> => {
    const headers = { "Content-Type": "application/json", "Cache-Control": "no-store", "Access-Control-Allow-Origin": deps.origin,
      "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" };
    const reply = (status: number, body: object) => new Response(JSON.stringify(body), { status, headers });
    if (request.headers.get("origin") && request.headers.get("origin") !== deps.origin) return reply(403, { error: "Origin denied" });
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (request.method !== "POST") return reply(405, { error: "POST required" });
    const token = request.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token) return reply(401, { error: "Sign in required" });
    let actor: { id: string } | null;
    try {
      actor = await deps.verify(token);
      if (!actor) return reply(401, { error: "Sign in required" });
      const access = await deps.access(token);
      if (!access.active || !access.operator) return reply(403, { error: "System Operator required" });
    } catch { return reply(403, { error: "Access could not be verified" }); }
    let command: Command;
    try {
      const reader = request.body?.getReader();
      if (!reader) return reply(400, { error: "Command required" });
      const chunks: Uint8Array[] = []; let size = 0;
      while (true) {
        const part = await reader.read(); if (part.done) break;
        size += part.value.byteLength;
        if (size > 4096) { await reader.cancel(); return reply(413, { error: "Command too large" }); }
        chunks.push(part.value);
      }
      const bytes = new Uint8Array(size); let offset = 0;
      for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
      const raw = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      command = parseCommand(JSON.parse(raw));
    } catch { return reply(400, { error: "Invalid account command" }); }
    let begun: Awaited<ReturnType<Dependencies["begin"]>>;
    try { begun = await deps.begin(actor.id, command); }
    catch { return reply(409, { error: "Account changed, command denied, or rate limited. Reload before retrying." }); }
    if (!begun.execute) return reply(200, { status: begun.status });
    if (command.command === "delete") {
      try {
        if (!begun.auth_user_id || !deps.deleteUser || !deps.finishDeletion) throw new Error("Deletion configuration unavailable");
        await deps.deleteUser(begun.auth_user_id);
        await deps.finishDeletion(actor.id, command.id, "succeeded");
        return reply(200, { status: "succeeded" });
      } catch (error) {
        const outcome = error instanceof ProviderRejected ? "failed" : "reconciliation";
        try { await deps.finishDeletion?.(actor.id, command.id, outcome); }
        catch { return reply(200, { status: "reconciliation" }); }
        return reply(200, { status: outcome });
      }
    }
    // A durable pending record precedes the non-transactional provider operation.
    // Any ambiguous provider/DB failure requires reconciliation; never replay automatically.
    try {
      if (!begun.email) throw new Error("Missing server invitation");
      const user = await deps.invite(begun.email);
      await deps.finish(actor.id, command.id, "succeeded", user.id);
      return reply(200, { status: "succeeded" });
    } catch (error) {
      const outcome = error instanceof ProviderRejected ? "failed" : "reconciliation";
      try {
        if (error instanceof ProviderRejected && error.code) await deps.finish(actor.id, command.id, outcome, undefined, error.code);
        else await deps.finish(actor.id, command.id, outcome);
      } catch { return reply(200, { status: "reconciliation" }); }
      return reply(200, { status: outcome });
    }
  };
}
