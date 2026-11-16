import type { ReactNode } from "react";
export function TableToolbar({
  children,
  label = "Table filters",
  className = "",
}: {
  children: ReactNode;
  label?: string;
  className?: string;
}) {
  return (
    <div className={`demo-filters table-toolbar ${className}`} role="group" aria-label={label}>
      {children}
    </div>
  );
}
