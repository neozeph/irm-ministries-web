import { expect, it, vi } from "vitest";
import { usersRepository, confirmAdminInvitation } from "./apiUsers";
import { getSupabase } from "./supabase";
vi.mock("./supabase", () => {
  const client = { rpc: vi.fn(), functions: { invoke: vi.fn() } };
  return { getSupabase: () => client };
});
const row = { id: "test-id", username: "Test Person", is_active: true, state: "active", invitation_id: null, invitation_revision: null, last_operation: null, created_at: "2026-11-15", updated_at: "revision" };
it("requests bounded server pages and strips unexpected provider fields from cached rows", async () => {
  vi.mocked(getSupabase().rpc).mockResolvedValue({ data: { rows: [{ ...row, display_name: "Legacy name must not enter cache", email: "private@example.test", access_token: "fictional" }], total: 1, page: 1, operator: false }, error: null } as never);
  const result = await usersRepository.list({ search: "Test", status: "active", page: 1 });
  expect(result.rows).toEqual([row]);
  expect(getSupabase().rpc).toHaveBeenCalledWith("list_admin_accounts", { p_search: "Test", p_status: "active", p_page: 1, p_size: 10 });
});
it("fails closed on a missing schema or malformed server contract", async () => {
  vi.mocked(getSupabase().rpc).mockResolvedValue({ data: { rows: [row], total: 1, page: 1, operator: "yes" }, error: null } as never);
  await expect(usersRepository.list({ search: "", status: "", page: 1 })).rejects.toThrow(/unavailable/);
});
it("uses only the trusted function for management, never profile table writes", async () => {
  vi.mocked(getSupabase().functions.invoke).mockResolvedValue({ data: { status: "reconciliation" }, error: null } as never);
  const c = { id: "test-operation", command: "invite" as const, email: "test@example.test" };
  expect(await usersRepository.command(c)).toBe("reconciliation");
  expect(getSupabase().functions.invoke).toHaveBeenCalledWith("user-management", { body: c });
});
it("does not report success for transport failures or an unexpected outcome", async () => {
  vi.mocked(getSupabase().functions.invoke).mockResolvedValue({ data: { status: "pending" }, error: null } as never);
  await expect(usersRepository.command({ id: "test", command: "activate" })).rejects.toThrow(/could not be confirmed/);
});
it("confirmation does not grant activation and rejects a failed acceptance RPC", async () => {
  vi.mocked(getSupabase().rpc).mockResolvedValueOnce({ data: false, error: null } as never).mockResolvedValueOnce({ data: null, error: {} } as never);
  await expect(confirmAdminInvitation()).resolves.toBeUndefined();
  await expect(confirmAdminInvitation()).rejects.toThrow(/not activated/);
});
