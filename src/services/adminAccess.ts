let generation = 0;
const checks = new WeakMap<
  object,
  { generation: number; until: number; promise: Promise<void> }
>();
export function forgetAccessCheck() {
  generation++;
}
export async function requireAdminAccess() {
  const { getSupabase } = await import("./supabase");
  const client = getSupabase(),
    cached = checks.get(client);
  if (cached && cached.generation === generation && cached.until > Date.now())
    return cached.promise;
  const promise = (async () => {
    const r = await client.rpc("get_admin_access");
    if (r.error || r.data?.length !== 1 || !r.data[0].is_active) {
      checks.delete(client);
      throw new Error("Administrator access could not be verified.");
    }
  })();
  checks.set(client, { generation, until: Date.now() + 60000, promise });
  return promise;
}
