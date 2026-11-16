import type { ReactNode } from "react";
import { Modal } from "./Modal";
import { Button } from "./Button";
export function ConfirmationModal({
  title,
  children,
  busy,
  error,
  onCancel,
  onConfirm,
  confirmLabel = "Delete",
}: {
  title: string;
  children: ReactNode;
  busy: boolean;
  error?: string;
  onCancel: () => void;
  onConfirm: () => void;
  confirmLabel?: string;
}) {
  return (
    <Modal open title={title} size="sm" busy={busy} onClose={onCancel}>
      <div className="confirmation-content">
        {children}
        {error && (
          <p role="alert" className="field-error">
            {error}
          </p>
        )}
        <div className="member-form-actions">
          <Button variant="quiet" disabled={busy} onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="destructive" loading={busy} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
