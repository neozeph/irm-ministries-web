export function StatusBadge({ value }: { value: string }) {
  const tone = ["active", "present", "posted", "open"].includes(value)
    ? "success"
    : ["visitor", "excused", "draft", "pending"].includes(value)
      ? "warning"
      : "neutral";
  return <span className={`demo-status status-${tone}`}>{value}</span>;
}
