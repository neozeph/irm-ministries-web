export function formatMoney(amountMinor: number) {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(amountMinor / 100);
}
export function formatDemoDate(date: string) {
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: "Asia/Manila",
    dateStyle: "medium",
  }).format(new Date(date + "T00:00:00+08:00"));
}

export function formatCompactMoney(amountMinor: number) {
  if (Math.abs(amountMinor) < 100_000) return formatMoney(amountMinor);
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    notation: "compact",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);
}
