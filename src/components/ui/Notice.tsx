import type { ReactNode } from "react";

export function Notice({ children, id, live = false }: {
  children: ReactNode; id?: string; live?: boolean;
}) {
  return <div id={id} className="notice" role={live ? "status" : "note"}>{children}</div>;
}
