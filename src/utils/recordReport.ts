import type { ExportSheet } from "./exports";

/** PDF summaries use exactly the same filtered, fully paged rows as the CSV. */
export function recordReport(
  kind: "members" | "giving" | "attendance",
  sheet: Pick<ExportSheet, "headers" | "rows">,
): Pick<ExportSheet, "charts" | "tables"> {
  const value = (row: (string | number)[], column: string) => row[sheet.headers.indexOf(column)];
  const series = (column: string, money = false) => {
    const totals = new Map<string, number>();
    for (const row of sheet.rows) {
      const label = String(value(row, column) || "Not recorded");
      const amount = money ? Math.round(Number(value(row, "Amount (PHP)")) * 100) : 1;
      if (!Number.isFinite(amount)) throw new Error("Export contains an invalid amount.");
      totals.set(label, (totals.get(label) ?? 0) + amount);
    }
    return [...totals].sort(([a], [b]) => a.localeCompare(b)).map(([label, total]) => ({ label, value: money ? total / 100 : total }));
  };
  if (kind === "members") return { charts: [
    { title: "Members by Group", data: series("Group") },
    { title: "Members by Status", data: series("Status") },
  ] };
  if (kind === "giving") return { charts: [
    { title: "Giving by Type", data: series("Type", true), money: true },
    { title: "Giving by Method", data: series("Method", true), money: true },
    { title: "Giving by Date", data: series("Date", true), money: true },
  ] };

  const services = new Map<string, typeof sheet.rows>();
  for (const row of sheet.rows) {
    const key = `${value(row, "Service Date")} · ${value(row, "Service Time")}`;
    if (!services.has(key)) services.set(key, []);
    services.get(key)!.push(row);
  }
  if (!services.size) services.set("", []);
  return {
    charts: [{ title: "Attendance Summary", data: ["Present", "Absent"].map(label => ({ label, value: sheet.rows.filter(row => value(row, "Status") === label).length })) }],
    tables: [...services].flatMap(([service, rows]) => ["Present", "Absent"].map(status => {
      const names = rows.filter(row => value(row, "Status") === status).map(row => String(value(row, "Member")));
      const columns: string[][] = [];
      for (let i = 0; i < names.length; i += 2) columns.push([names[i], names[i + 1] ?? ""]);
      return { title: `${service ? service + " — " : ""}${status} (${names.length})`, headers: ["Name", "Name"], rows: columns };
    })),
  };
}
