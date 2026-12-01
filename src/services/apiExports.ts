import { recordReport } from "../utils/recordReport";
import { getSupabase } from "./supabase";
import { exportSheet, type ExportSheet } from "../utils/exports";
export interface ExportFilters {
  from?: string;
  to?: string;
  search?: string;
  group?: string;
  status?: string;
  serviceId?: string;
}
const columns = {
  members: [
    "Name",
    "Group",
    "Contact Number",
    "Address",
    "Status",
    "Date Added",
  ],
  giving: ["Date", "Giver", "Type", "Method", "Amount (PHP)"],
  attendance: ["Member", "Group", "Status", "Service Date", "Service Time"],
};
export async function loadExport(
  kind: keyof typeof columns,
  filters: ExportFilters,
  allowed: () => boolean = () => true,
) {
  const rows: Record<string, string | number | null>[] = [];
  for (let offset = 0; ; offset += 500) {
    if (!allowed()) return;
    const r = await getSupabase().rpc("export_church_rows", {
      p_kind: kind,
      p_from: filters.from || undefined,
      p_to: filters.to || undefined,
      p_search: filters.search || "",
      p_group: filters.group || "",
      p_status: filters.status || "",
      p_service_id: filters.serviceId || undefined,
      p_offset: offset,
      p_size: 500,
    });
    if (!allowed()) return;
    if (r.error || !Array.isArray(r.data))
      throw new Error("Export unavailable");
    const page = r.data as unknown as typeof rows;
    rows.push(...page);
    if (page.length < 500) break;
  }
  return {
    headers: columns[kind],
    rows: rows.map((row) => columns[kind].map((c) => row[c] ?? "")),
  };
}
export async function exportRecords(
  kind: keyof typeof columns,
  filters: ExportFilters,
  format: "csv" | "pdf",
  allowed: () => boolean,
  metadata: Partial<ExportSheet> = {},
) {
  const data = await loadExport(kind, filters, allowed);
  if (!data || !allowed()) return;
  const sheet: ExportSheet = {
    title: `IRM Ministries - ${kind}`,
    subtitle: [filters.from, filters.to].filter(Boolean).join(" to "),
    filename: `irm-${kind}-${filters.serviceId ? "service-" : ""}${filters.from || new Date().toISOString().slice(0, 10)}`,
    ...data,
    ...metadata,
    ...(format === "pdf" ? recordReport(kind, data) : {}),
  };
  await exportSheet(sheet, format, allowed);
}
