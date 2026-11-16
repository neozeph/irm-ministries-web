import type { ReactNode } from "react";

const tones = {
  information: "",
  success: "notice-success",
  warning: "notice-warning",
  error: "notice-error",
};
export function Notice({
  children,
  id,
  live = false,
  tone = "information",
}: {
  children: ReactNode;
  id?: string;
  live?: boolean;
  tone?: keyof typeof tones;
}) {
  return (
    <div
      id={id}
      className={"notice " + tones[tone]}
      role={live ? "status" : "note"}
    >
      {children}
    </div>
  );
}
