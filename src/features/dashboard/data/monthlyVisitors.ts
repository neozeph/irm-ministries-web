export interface VisitorPeriod { start: string; today: string }
export interface VisitorMemberRow {
  id: string;
  added_on: string;
  status: string;
}
export function manilaVisitorPeriod(now = new Date()): VisitorPeriod {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) => parts.find(p => p.type === type)!.value;
  const today = `${part("year")}-${part("month")}-${part("day")}`;
  return { start: today.slice(0, 7) + "-01", today };
}
// Member registrations are unique by ID; attendance is not part of this metric.
export function countMonthlyVisitors(rows: VisitorMemberRow[], period: VisitorPeriod) {
  return new Set(rows.filter(row => row.status === "visitor"
    && row.added_on >= period.start && row.added_on <= period.today)
    .map(row => row.id)).size;
}
