import { useContext, useId, type ReactNode } from "react";
import { WorkspaceContext } from "../../layouts/admin/WorkspaceContext";
import { Plus } from "lucide-react";
import { Button } from "../../ui/Button";
import { Notice } from "../../ui/Notice";
import { PageHeader } from "../../ui/PageHeader";

export function WorkspacePage({
  title,
  description,
  action,
  onAction,
  actionDisabled = false,
  children,
  demo = false,
  connected = false,
  readOnly = false,
  actions,
  notice,
}: {
  title: string;
  description: string;
  action?: string;
  onAction?: () => void;
  actionDisabled?: boolean;
  demo?: boolean;
  connected?: boolean;
  readOnly?: boolean;
  actions?: ReactNode;
  notice?: string;
  children: ReactNode;
}) {
  const noticeId = useId();
  const inWorkspace = useContext(WorkspaceContext);
  const controls = (
    <div className="workspace-actions">
      {actions}
      {action && (
        <Button
          className="workspace-primary-action"
          aria-label={action}
          title={action}
          disabled={!onAction || actionDisabled}
          onClick={onAction}
          aria-describedby={!connected || notice ? noticeId : undefined}
        >
          <Plus size={15} aria-hidden="true" />
          <span className="action-label">{action}</span>
        </Button>
      )}
    </div>
  );
  return (
    <>
      {(!connected || notice) && (
        <Notice id={noticeId}>
          {notice ??
            (connected
              ? readOnly
                ? "Saved member records. Church privacy approval is required before collecting real personal details."
                : "Member records are saved. Church privacy approval is required before collecting real personal details."
              : demo
                ? "Demonstration data only. Changes reset on reload. Saved Members records are separate."
                : "Read-only workspace preview. Management actions are unavailable.")}
        </Notice>
      )}
      <PageHeader
        title={title}
        description={inWorkspace ? "" : description}
        action={controls}
      />
      {children}
    </>
  );
}
