import type { ReactNode } from "react";

export function SectionHeading({
  children,
  id,
  as: Tag = "h2",
  tone = "dark",
  className = "",
}: {
  children: ReactNode;
  id?: string;
  as?: "h1" | "h2";
  tone?: "light" | "dark";
  className?: string;
}) {
  return (
    <Tag
      id={id}
      className={[
        "landing-heading font-display font-normal leading-[1.15] tracking-normal",
        Tag === "h1" ? "text-display" : "text-section",
        tone === "light" ? "landing-heading-light" : "landing-heading-dark",
        className,
      ].join(" ")}
    >
      {children}
    </Tag>
  );
}
