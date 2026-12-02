// @vitest-environment node
import { expect, it, vi } from "vitest";
import { createHandler, ProviderRejected, type Dependencies } from "../../../supabase/functions/user-management/handler";
const id = "11111111-1111-4111-8111-111111111111";
const command = { id, command: "invite", name: "Test Person", email: "test@example.test" };
function setup() {
  const deps: Dependencies = {
    origin: "https://staging.example.test", verify: vi.fn(async () => ({ id: "verified-actor" })),
    access: vi.fn(async () => ({ active: true, operator: true })),
    begin: vi.fn(async () => ({ execute: true, status: "pending", email: "server@example.test" })),
    invite: vi.fn(async () => ({ id: "provider-user" })), finish: vi.fn(async () => {}),
  };
  const send = (body: unknown = command, token = "test-session") => createHandler(deps)(new Request("https://edge.example.test/", {
    method: "POST", headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), "Content-Type": "application/json" }, body: JSON.stringify(body),
  }));
  return { deps, send };
}
it("accepts an email-only invitation without inventing a client display name", async () => {
  const { deps, send } = setup();
  const invitation = { id, command: "invite", email: "test@example.test" };
  expect((await send(invitation)).status).toBe(200);
  expect(deps.begin).toHaveBeenCalledWith("verified-actor", invitation);
});
it('accepts an explicit renewal reason and uses only the reserved recipient',async()=>{
 const {deps,send}=setup();const renewal={id,command:'renew',target:id,revision:'2026-11-16T00:00:00Z',reason:'Recipient ready'};
 expect(await(await send(renewal)).json()).toEqual({status:'succeeded'});
 expect(deps.begin).toHaveBeenCalledWith('verified-actor',renewal);expect(deps.invite).toHaveBeenCalledWith('server@example.test');
 expect((await send({...renewal,reason:undefined})).status).toBe(400);
});
it("denies anonymous requests before privileged work", async () => {
  const { deps, send } = setup(); expect((await send(command, "")).status).toBe(401); expect(deps.begin).not.toHaveBeenCalled();
});
it.each([null, { id: "unapproved" }])("denies unapproved or invalid provider identity %s", async identity => {
  const { deps, send } = setup(); vi.mocked(deps.verify).mockResolvedValue(identity);
  vi.mocked(deps.access).mockResolvedValue({ active: false, operator: false });
  expect([401, 403]).toContain((await send()).status); expect(deps.begin).not.toHaveBeenCalled();
});
it.each(["invite", "renew", "resend", "cancel", "activate", "deactivate"])("denies ordinary active admin %s before parsing/provider calls", async action => {
  const { deps, send } = setup(); vi.mocked(deps.access).mockResolvedValue({ active: true, operator: false });
  expect((await send({ ...command, command: action })).status).toBe(403); expect(deps.invite).not.toHaveBeenCalled(); expect(deps.begin).not.toHaveBeenCalled();
});
it.each([{ actor: "forged" }, { role: "operator" }, { redirectTo: "https://evil.test" }])("rejects forged/extra fields %s", async extra => {
  const { deps, send } = setup(); expect((await send({ ...command, ...extra })).status).toBe(400); expect(deps.begin).not.toHaveBeenCalled();
});
it("uses provider identity and server-reserved email, not browser authority, and returns no provider object", async () => {
  const { deps, send } = setup(); const r = await send(); expect(await r.json()).toEqual({ status: "succeeded" });
  expect(deps.begin).toHaveBeenCalledWith("verified-actor", command);
  expect(deps.invite).toHaveBeenCalledWith("server@example.test");
  expect(deps.finish).toHaveBeenCalledWith("verified-actor", id, "succeeded", "provider-user");
});
it("never repeats a durable idempotent operation", async () => {
  const { deps, send } = setup(); vi.mocked(deps.begin).mockResolvedValue({ execute: false, status: "reconciliation" });
  expect(await (await send()).json()).toEqual({ status: "reconciliation" }); expect(deps.invite).not.toHaveBeenCalled();
});
it("records a definitive provider rejection without exposing its error", async () => {
  const { deps, send } = setup(); vi.mocked(deps.invite).mockRejectedValue(new ProviderRejected("sensitive provider body"));
  expect(await (await send()).json()).toEqual({ status: "failed" });
  expect(deps.finish).toHaveBeenCalledWith("verified-actor", id, "failed");
});
it.each(["provider", "database"])("keeps %s ambiguity in reconciliation, never deleting/recreating accounts", async stage => {
  const { deps, send } = setup();
  if (stage === "provider") vi.mocked(deps.invite).mockRejectedValue(new Error("sensitive token"));
  else vi.mocked(deps.finish).mockRejectedValueOnce(new Error("database unavailable"));
  expect(await (await send()).json()).toEqual({ status: "reconciliation" });
  expect(deps.finish).toHaveBeenLastCalledWith("verified-actor", id, "reconciliation"); expect(deps.invite).toHaveBeenCalledTimes(1);
});
it("returns reconciliation even when the durable pending completion cannot be updated", async () => {
  const { deps, send } = setup(); vi.mocked(deps.invite).mockRejectedValue(new Error("timeout")); vi.mocked(deps.finish).mockRejectedValue(new Error("offline"));
  expect(await (await send()).json()).toEqual({ status: "reconciliation" });
});
it("rejects cross-origin requests and oversize bodies without provider work", async () => {
  const { deps } = setup(); const handle = createHandler(deps);
  expect((await handle(new Request("https://edge.test", { method: "POST", headers: { Origin: "https://evil.test" } }))).status).toBe(403);
  expect((await handle(new Request("https://edge.test", { method: "POST", headers: { Authorization: "Bearer test" }, body: "x".repeat(4097) }))).status).toBe(413);
  expect(deps.begin).not.toHaveBeenCalled();
});

it('accepts explicit reissue with target, revision and reason and uses only reserved email', async () => {
 const {deps,send}=setup();const body={id,command:'reissue',target:id,revision:'2026-11-15T00:00:00Z',reason:'Mail recovered'};
 expect(await (await send(body)).json()).toEqual({status:'succeeded'});
 expect(deps.begin).toHaveBeenCalledWith('verified-actor',body);expect(deps.invite).toHaveBeenCalledWith('server@example.test');
});
it.each([undefined,'','x'])('rejects reissue without a valid reason %s',async reason=>{
 const {deps,send}=setup();expect((await send({id,command:'reissue',target:id,revision:'2026-11-15T00:00:00Z',reason})).status).toBe(400);expect(deps.begin).not.toHaveBeenCalled();
});

it('records an allowlisted provider category without exposing provider details', async()=>{
 const {deps,send}=setup();vi.mocked(deps.invite).mockRejectedValue(new ProviderRejected('secret provider body','rate_limited'));
 expect(await(await send()).json()).toEqual({status:'failed'});
 expect(deps.finish).toHaveBeenCalledWith('verified-actor',id,'failed',undefined,'rate_limited');
});

it("deletes only the server-reserved Auth identity after typed confirmation",async()=>{
 const {deps,send}=setup();deps.deleteUser=vi.fn(async()=>{});deps.finishDeletion=vi.fn(async()=>{});
 vi.mocked(deps.begin).mockResolvedValue({execute:true,status:'pending',auth_user_id:'server-target'});
 const deletion={id,command:'delete',target:id,revision:'2026-12-02T00:00:00Z',reason:'Remove test account',confirmation:'DELETE ACCOUNT'};
 expect(await(await send(deletion)).json()).toEqual({status:'succeeded'});
 expect(deps.deleteUser).toHaveBeenCalledWith('server-target');expect(deps.invite).not.toHaveBeenCalled();
 expect(deps.finishDeletion).toHaveBeenCalledWith('verified-actor',id,'succeeded');
 expect((await send({...deletion,confirmation:'delete'})).status).toBe(400);
});
it("does not retry an ambiguous Auth deletion",async()=>{
 const {deps,send}=setup();deps.deleteUser=vi.fn(async()=>{throw new Error('timeout');});deps.finishDeletion=vi.fn(async()=>{});
 vi.mocked(deps.begin).mockResolvedValue({execute:true,status:'pending',auth_user_id:'server-target'});
 const response=await send({id,command:'delete',target:id,revision:'2026-12-02T00:00:00Z',reason:'Remove test',confirmation:'DELETE ACCOUNT'});
 expect(await response.json()).toEqual({status:'reconciliation'});expect(deps.deleteUser).toHaveBeenCalledTimes(1);
 expect(deps.finishDeletion).toHaveBeenCalledWith('verified-actor',id,'reconciliation');
});
