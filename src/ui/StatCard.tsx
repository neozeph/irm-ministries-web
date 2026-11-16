import type { ReactNode } from "react";
export function StatCard({
  label,
  value,
  hint,
  testId,
  className = "",
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  testId?: string;
  className?: string;
}) {
  return (
    <div className={`stat-card ${className}`}>
      <dt>{label}</dt>
      <dd data-testid={testId}>{value}</dd>
      {hint && <p>{hint}</p>}
    </div>
  );
}
