export interface ServiceDateRange { from: string; to: string }
export function serviceDateRange(month: string, year: string): ServiceDateRange | undefined {
  if (!/^\d{4}$/.test(year) || Number(year) < 1) return undefined;
  if (month && !/^(0[1-9]|1[0-2])$/.test(month)) return undefined;
  const lastDay = month ? new Date(Date.UTC(Number(year), Number(month), 0)).getUTCDate() : 31;
  return {from:`${year}-${month || "01"}-01`,to:`${year}-${month || "12"}-${lastDay}`};
}
export function formatServiceTime(time: string) {
  const [hour, minute] = time.split(":");
  const h = Number(hour);
  return `${h % 12 || 12}:${minute} ${h < 12 ? "AM" : "PM"}`;
}
