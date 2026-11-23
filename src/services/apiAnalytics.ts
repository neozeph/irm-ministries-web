import { getSupabase } from "./supabase";
import type {
  AnalyticsRepository,
  ChurchDashboard,
  ChurchReport,
} from "../features/reports/analyticsTypes";
export const analyticsRepository: AnalyticsRepository = {
  async dashboard() {
    const r = await getSupabase().rpc("church_dashboard");
    if (r.error || !r.data) throw new Error("Dashboard could not be loaded.");
    if (!("latestSunday" in (r.data as object)))
      throw new Error("Dashboard schema update required: apply the dashboard refinements migration in staging.");
    const dashboard = r.data as unknown as ChurchDashboard;
    if (!Number.isSafeInteger(dashboard.monthlyVisitors) || dashboard.monthlyVisitors < 0)
      throw new Error("Dashboard visitor count unavailable. Apply the dashboard summary migration.");
    return dashboard;
  },
  async report(month, page = 1) {
    const r = await getSupabase().rpc("church_report_page", { p_month: month, p_page: page, p_size: 10 });
    if (r.error || !r.data) throw new Error("Report could not be loaded.");
    return r.data as unknown as ChurchReport;
  },
};
