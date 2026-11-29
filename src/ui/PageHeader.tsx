import { useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { MobilePageHeaderTarget } from "./MobilePageHeader";

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  const target = useContext(MobilePageHeaderTarget);
  const header = (
    <div className="page-head">
      <div>
        <h1 title={title}>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
  return target ? createPortal(header, target) : header;
}
