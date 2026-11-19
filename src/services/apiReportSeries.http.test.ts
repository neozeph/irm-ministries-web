// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
let denied: boolean, failAttendance: boolean;
let releaseGiving: () => void;
let givingGate: Promise<void> | undefined;
const requests: { url: URL; method: string }[] = [];
beforeEach(() => {
  vi.resetModules(); requests.length = 0; denied = false; failAttendance = false; givingGate = undefined;
  vi.stubEnv("VITE_SUPABASE_URL", "http://127.0.0.1:54329");
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "fictional-public-key");
  vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : String(input)); requests.push({ url, method: init?.method ?? "GET" });
    if (url.pathname.endsWith("/get_admin_access")) return new Response(JSON.stringify([{ is_active: !denied }]), { status: 200 });
    if (url.pathname.endsWith("/giving_records")) {
      await givingGate;
      return new Response(JSON.stringify([{ id: "fictional-receipt", giving_date: "2020-01-05", amount: "125.00" }]), { status: 200 });
    }
    if (url.pathname.endsWith("/service_attendance")) return new Response(JSON.stringify(failAttendance ? { message: "Fictional failure" } : [{ id: "fictional-attendance", service_id: "fictional-service", member_id: "fictional-member", members: { full_name: "Fictional Member", category_code: "YWAP" } }]), { status: failAttendance ? 500 : 200 });
    throw new Error("Unexpected external request");
  }));
});
afterEach(() => { releaseGiving?.(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
const load = async () => (await import("./apiReportSeries")).loadReportSeries("2020-01-01");
it("starts the independent attendance read before giving finishes and preserves exact results", async () => {
  givingGate = new Promise<void>(resolve => { releaseGiving = resolve; });
  const pending = load();
  try {
    await vi.waitFor(() => expect(requests.some(r => r.url.pathname.endsWith("/service_attendance"))).toBe(true), { timeout: 1000 });
  } finally { releaseGiving(); }
  const data = await pending;
  expect(data.weeklyGiving.map(w => w.value)).toEqual([125, 0, 0, 0, 0]);
  expect(data.topAttendees).toEqual([{ id: "fictional-member", name: "Fictional Member", group: "YWAP", count: 1 }]);
  const attendance = requests.find(r => r.url.pathname.endsWith("/service_attendance"))!.url;
  expect(attendance.searchParams.getAll("services.service_date")).toEqual(["gte.2020-01-01", "lte.2020-01-31"]);
});
it("keeps attendance failures as errors rather than fabricated empty results", async () => {
  failAttendance = true; await expect(load()).rejects.toThrow("Faithful attendees could not be loaded");
});
it("does not issue either dataset read after authorization denial", async () => {
  denied = true; await expect(load()).rejects.toThrow("Administrator access could not be verified");
  expect(requests).toHaveLength(1);
});
