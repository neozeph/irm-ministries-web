import { privateCacheEpoch } from "../../services/queryClient";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { WorkspacePage } from "../../components/workspace/WorkspacePage";
import { analyticsRepository } from "../../services/apiAnalytics";
import { loaderKey } from "../../utils/loaderKey";
import { SelectField } from "../../ui/SelectField";
import { TableToolbar } from "../../ui/TableToolbar";
import { Panel } from "../../ui/Panel";
import { StatCard } from "../../ui/StatCard";
import { ExportDropdown } from "../../ui/ExportDropdown";
import { Button } from "../../ui/Button";
import { MobileExportAction } from "../../ui/MobileExportAction";
import { Pagination } from "../../ui/Pagination";
import { BarChart, LineChart, PieChart } from "../../ui/Charts";
import { GroupTag } from "../../ui/GroupTag";
import { memberInitials } from "../members/memberPresentation";
import { groupClasses } from "../../ui/GroupTag";
import { manilaToday } from "../members/memberValidation";
import { formatMoney, formatCompactMoney, formatDemoDate } from "../../utils/formatters";
import { exportSheet, type ExportSheet } from "../../utils/exports";
import { loadReportExport } from "./reportExport";
import { exportRecords } from "../../services/apiExports";
import type { AnalyticsRepository, ChurchReport } from "./analyticsTypes";
export function reportSheet(r: ChurchReport): ExportSheet {
  return {
    title: r.church.church_name,
    subtitle: `Monthly Church Report · ${r.month.slice(0, 7)}`,
    filename: `irm-monthly-report-${r.month.slice(0, 7)}`,
    summary: [
      `Total Giving: ${formatMoney(Math.round(r.totalGiving * 100))}`,
      `Average Attendance: ${r.averageAttendance}`,
      `New Members: ${r.newMembers}`,
      `Services Held: ${r.servicesHeld}`,
    ],
    headers: [],
    rows: [],
    tables: [
      { title: "Giving by Type", headers: ["Type", "Amount (PHP)"], rows: r.byType.map(d => [d.label, d.value.toFixed(2)]) },
      { title: "Giving by Method", headers: ["Method", "Amount (PHP)"], rows: r.byMethod.map(d => [d.label, d.value.toFixed(2)]) },
      { title: "Weekly Giving", headers: ["Week", "Amount (PHP)"], rows: r.weeklyGiving.map(d => [d.label, d.value.toFixed(2)]) },
      { title: "Attendance per Service", headers: ["Date", "Time", "Present"], rows: r.services.map(s => [s.date, s.time, s.count]) },
      { title: "Faithful Attendees", headers: ["Member", "Group", "Services Attended"], rows: r.topAttendees.map(m => [m.name, m.group, m.count]) },
    ],
    charts: [
      { title: "Giving by Type", data: r.byType, money: true },
      { title: "Giving by Method", data: r.byMethod, money: true },
      { title: "Weekly Giving", data: r.weeklyGiving, money: true },
      {
        title: "Attendance per Service",
        data: r.services.map((s) => ({
          label: s.date + " " + s.time,
          value: s.count,
        })),
      },
    ],
  };
}
export function ChurchReportsPage({
  repository = analyticsRepository,
}: {
  repository?: AnalyticsRepository;
}) {
  const client = useQueryClient();
  const today = manilaToday(),
    [month, setMonth] = useState(today.slice(5, 7)),
    [year, setYear] = useState(today.slice(0, 4)),
    [exporting, setExporting] = useState(false),
    [error, setError] = useState("");
  const date = `${year}-${month}-01`,
    end = new Date(Number(year), Number(month), 0).getDate(),
    to = `${year}-${month}-${end}`;
  const [attendeePosition, setAttendeePosition] = useState({ period: "", page: 1 });
  const requestedPage = attendeePosition.period === date ? attendeePosition.page : 1;
  const query = useQuery({
    queryKey: ["church-analytics", "report", loaderKey(repository), date, requestedPage],
    queryFn: () => repository.report(date, requestedPage),
    placeholderData: previous => previous?.month === date ? previous : undefined,
  });
  const r = query.data;
  const attendeePage = r?.attendeePage ?? requestedPage;
  const attendeeRows = r?.topAttendees ?? [];
  return (
    <WorkspacePage connected title="Reports" description="">
      <TableToolbar label="Reporting period">
        <SelectField
          label="Month"
          value={month}
          onChange={(e) => { setMonth(e.target.value); setAttendeePosition({ period: "", page: 1 }); }}
        >
          {Array.from({ length: 12 }, (_, i) => (
            <option key={i} value={String(i + 1).padStart(2, "0")}>
              {new Intl.DateTimeFormat("en-PH", { month: "long" }).format(
                new Date(2026, i, 1),
              )}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Year"
          value={year}
          onChange={(e) => { setYear(e.target.value); setAttendeePosition({ period: "", page: 1 }); }}
        >
          {Array.from(
            { length: Math.max(11, Number(today.slice(0, 4)) - 2000 + 1) },
            (_, i) => Number(today.slice(0, 4)) - i,
          ).map((y) => (
            <option key={y}>{y}</option>
          ))}
        </SelectField>
        <MobileExportAction><Button
          disabled={!r || query.isFetching}
          loading={exporting}
          onClick={async () => {
            if (!r) return;
            setExporting(true);
            setError("");
            try {
              const epoch = privateCacheEpoch(client);
              const allowed = () => epoch === privateCacheEpoch(client);
              const report = await loadReportExport(repository, date, allowed);
              if (report) await exportSheet(reportSheet(report), "pdf", allowed);
            } catch {
              setError("Report export failed. Retry.");
            } finally {
              setExporting(false);
            }
          }}
        >
          Export Report
        </Button></MobileExportAction>
      </TableToolbar>
      {error && <p role="alert">{error}</p>}
      {query.isPending ? (
        <p role="status">Loading monthly report…</p>
      ) : query.isError || !r ? (
        <p role="alert">
          Report unavailable.{" "}
          <Button onClick={() => void query.refetch()}>Retry</Button>
        </p>
      ) : (
        <>
          <dl className="giving-summary demo-metrics giving-record-metrics report-metrics">
            {[
              {label:"Total Giving",value:formatCompactMoney(Math.round(r.totalGiving*100)),tone:"total"},
              {label:"Average Attendance",value:new Intl.NumberFormat("en-PH",{notation:"compact",maximumFractionDigits:2}).format(r.averageAttendance),tone:"attendance"},
              {label:"New Members",value:new Intl.NumberFormat("en-PH",{notation:"compact",maximumFractionDigits:2}).format(r.newMembers),tone:"members"},
              {label:"Services Held",value:new Intl.NumberFormat("en-PH",{notation:"compact",maximumFractionDigits:2}).format(r.servicesHeld),tone:"services"},
            ].map(metric=><StatCard key={metric.label} label={metric.label} value={metric.value} className={`giving-metric report-metric-${metric.tone}`}/>)}
          </dl>
          <div className="workspace-grid report-chart-row report-pie-row">
            <Panel title="Giving by Type"><PieChart label="Giving by Type" data={r.byType}/></Panel>
            <Panel title="Giving by Method"><PieChart label="Giving by Method" data={r.byMethod}/></Panel>
          </div>
          <div className="workspace-grid report-chart-row report-trend-row mt-6">
            <Panel title="Weekly Giving"><LineChart label={`Weekly giving for ${year}-${month}`} data={r.weeklyGiving}/></Panel>
            <Panel title="Attendance per Service"><BarChart label="Attendance per Service" data={r.services.map(service=>({label:formatDemoDate(service.date),value:service.count}))}/></Panel>
          </div>
          <Panel title="Faithful Attendees" className="mt-6">
            {r.topAttendees.length?<><div className="faithful-table-scroll" role="region" aria-label="Faithful attendees table" aria-busy={query.isFetching} tabIndex={0}>
              <table className="demo-table faithful-table"><thead><tr><th>Member</th><th>Group</th><th>Services attended</th></tr></thead>
              <tbody>{attendeeRows.map(member=><tr key={member.id}>
                <th scope="row"><span className="member-identity"><span className={`member-avatar ${groupClasses[member.group]}`} aria-hidden="true">{memberInitials(member.name)}</span>{member.name}</span></th>
                <td><GroupTag group={member.group}/></td><td>{member.count} / {r.servicesHeld}</td>
              </tr>)}</tbody></table>
            </div>
            <Pagination page={attendeePage} total={r.attendeeTotal} pageSize={10}
              busy={query.isFetching} onPage={page=>setAttendeePosition({period:date,page})} label="Faithful attendees"/>
            </>:<p>No attendance in this period.</p>}
          </Panel>
          <Panel title="Export Data" className="mt-6 report-export-panel">
            <div className="workspace-actions">
              {(["members", "attendance", "giving"] as const).map((kind) => (
                <ExportDropdown
                  key={kind}
                  label={
                    kind === "members"
                      ? "Members"
                      : `${kind === "giving" ? "Giving" : "Attendance"} (${year}-${month})`
                  }
                  onExport={(format, allowed) =>
                    exportRecords(
                      kind,
                      kind === "members" ? {} : { from: date, to },
                      format,
                      allowed,
                      {
                        title: `${r.church.church_name} - ${kind}`,
                        filename: `irm-${kind}-${kind === "members" ? "all" : year + "-" + month}`,
                      },
                    )
                  }
                />
              ))}
            </div>
          </Panel>
        </>
      )}
    </WorkspacePage>
  );
}
