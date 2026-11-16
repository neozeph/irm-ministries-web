import { expect, it, vi } from "vitest";
import { requireAdminAccess, forgetAccessCheck } from "./adminAccess";
const rpc = vi.fn();
const client = { rpc };
vi.mock("./supabase", () => ({ getSupabase: () => client }));
it("shares approval checks within the session and clears them on account changes", async () => {
  forgetAccessCheck();
  rpc.mockResolvedValue({ data: [{ is_active: true }], error: null });
  await Promise.all([requireAdminAccess(), requireAdminAccess()]);
  await requireAdminAccess();
  expect(rpc).toHaveBeenCalledTimes(1);
  forgetAccessCheck();
  rpc.mockResolvedValue({ data: [{ is_active: false }], error: null });
  await expect(requireAdminAccess()).rejects.toThrow(/access/);
  expect(rpc).toHaveBeenCalledTimes(2);
});
