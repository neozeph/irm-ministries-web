import { loadReportSeries } from "./apiReportSeries";
import { manilaVisitorPeriod } from "../features/dashboard/data/monthlyVisitors";
import { loadMonthlyVisitors } from "./apiVisitorAnalytics";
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
    const monthlyVisitors = await loadMonthlyVisitors(
      manilaVisitorPeriod(new Date(dashboard.date + "T00:00:00+08:00")),
    );
    return { ...dashboard, monthlyVisitors };
  },
  async report(month) {
    const r = await getSupabase().rpc("church_report", { p_month: month });
    if (r.error || !r.data) throw new Error("Report could not be loaded.");
    const report=r.data as unknown as ChurchReport;
    return {...report,...await loadReportSeries(report.month)};
  },
};
