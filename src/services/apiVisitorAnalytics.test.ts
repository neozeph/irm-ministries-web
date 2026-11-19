// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
let count: number | null, denied: boolean, failed: boolean;
const calls: { path: string; method: string; headers: Headers; url: URL }[] = [];
const period = { start: "2026-11-01", today: "2026-11-19" };
beforeEach(() => {
  vi.resetModules(); count = 1200; denied = false; failed = false; calls.length = 0;
  vi.stubEnv("VITE_SUPABASE_URL", "http://127.0.0.1:54329");
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "fictional-public-key");
  vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    const method = init?.method ?? "GET", headers = new Headers(init?.headers);
    calls.push({ path: url.pathname, method, headers, url });
    if (url.pathname.endsWith("/get_admin_access")) return new Response(JSON.stringify([{ profile_id: "10000000-0000-4000-8000-000000000001", is_active: !denied }]), { status: 200 });
    if (url.pathname !== "/rest/v1/members") throw new Error("Unexpected external request");
    if (failed) return new Response(JSON.stringify({ message: "Fictional read failure" }), { status: 500 });
    return new Response(method === "HEAD" ? null : "[]", { status: 200, headers: count === null ? {} : { "Content-Range": `*/${count}` } });
  }));
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
const load = async () => (await import("./apiVisitorAnalytics")).loadMonthlyVisitors(period);
it("counts beyond the row cap using one filtered HEAD without downloading members", async () => {
  expect(await load()).toBe(1200);
  const reads = calls.filter(c => c.path.endsWith("/members"));
  expect(reads).toHaveLength(1); expect(reads[0].method).toBe("HEAD");
  expect(reads[0].headers.get("prefer")).toContain("count=exact");
  expect(reads[0].url.searchParams.get("status")).toBe("eq.visitor");
  expect(reads[0].url.searchParams.getAll("added_on")).toEqual(["gte.2026-11-01", "lte.2026-11-19"]);
  expect(calls[0].path).toContain("get_admin_access");
});
it("uses zero only for a successful exact zero count", async () => { count = 0; expect(await load()).toBe(0); });
it.each([null, -1, NaN])("rejects unavailable or invalid count %s", async value => {
  count = value; await expect(load()).rejects.toThrow("Monthly visitors could not be loaded");
});
it("does not turn a network/provider failure into zero", async () => { failed = true; await expect(load()).rejects.toThrow("Monthly visitors could not be loaded"); });
it("denies the request before reading members when approval is inactive", async () => {
  denied = true; await expect(load()).rejects.toThrow("Administrator access could not be verified");
  expect(calls.some(c => c.path.endsWith("/members"))).toBe(false);
});
