import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

let locks = 0;
let originalOverflow = "";
let originalPadding = "";
function lockScroll() {
  if (locks++ === 0) {
    originalOverflow = document.body.style.overflow;
    originalPadding = document.body.style.paddingRight;
    const width = document.documentElement.clientWidth;
    const gap = width > 0 ? window.innerWidth - width : 0;
    if (gap > 0)
      document.body.style.paddingRight = `${parseFloat(getComputedStyle(document.body).paddingRight) + gap}px`;
    document.body.style.overflow = "hidden";
  }
  return () => {
    if (--locks === 0) {
      document.body.style.overflow = originalOverflow;
      document.body.style.paddingRight = originalPadding;
    }
  };
}

export function Modal({
  open,
  title,
  description,
  size = "md",
  busy = false,
  onClose,
  children,
  footer,
}: {
  open: boolean;
  title: string;
  description?: string;
  size?: "sm" | "md" | "lg";
  busy?: boolean;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const current = useRef({ busy, onClose });
  current.current = { busy, onClose };
  useLayoutEffect(() => {
    if (!open || !dialog.current) return;
    const element = dialog.current;
    const trigger =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const unlock = lockScroll();
    element.showModal();
    (
      element.querySelector<HTMLElement>(
        "input:not([disabled]),select:not([disabled]),textarea:not([disabled])",
      ) ?? element
    ).focus();
    const dismiss = () => {
      if (!current.current.busy) current.current.onClose();
    };
    const cancel = (event: Event) => {
      event.preventDefault();
      dismiss();
    };
    const keydown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        dismiss();
      }
      if (event.key !== "Tab") return;
      const items = Array.from(
        element.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        ),
      ).filter(
        (item) =>
          !item.matches(':disabled,input[type="hidden"]') &&
          !item.closest("[hidden],[inert],fieldset:disabled") &&
          item.getAttribute("aria-hidden") !== "true" &&
          getComputedStyle(item).display !== "none" &&
          getComputedStyle(item).visibility !== "hidden",
      );
      const first = items[0],
        last = items[items.length - 1];
      if (!first) {
        event.preventDefault();
        element.focus();
      } else if (
        event.shiftKey &&
        (document.activeElement === first || document.activeElement === element)
      ) {
        event.preventDefault();
        last?.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last || document.activeElement === element)
      ) {
        event.preventDefault();
        first.focus();
      }
    };
    element.addEventListener("cancel", cancel);
    element.addEventListener("keydown", keydown);
    return () => {
      element.removeEventListener("cancel", cancel);
      element.removeEventListener("keydown", keydown);
      element.close();
      unlock();
      // The opener may be re-enabled by the same React commit that closes us.
      queueMicrotask(() => {
        if (!document.querySelector("dialog[open]") && trigger?.isConnected && !trigger.matches(":disabled"))
          trigger.focus({ preventScroll: true });
      });
    };
  }, [open]);
  if (!open) return null;
  return createPortal(
    <dialog
      ref={dialog}
      className={`admin-modal modal-${size}`}
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-description` : undefined}
      aria-modal="true"
      aria-busy={busy || undefined}
      tabIndex={-1}
      onClick={(event) => {
        if (event.target !== event.currentTarget || busy) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom
        )
          onClose();
      }}
    >
      <header className="modal-heading">
        <div>
          <h2 id={`${id}-title`}>{title}</h2>
          {description && <p id={`${id}-description`}>{description}</p>}
        </div>
        <button
          type="button"
          className="shell-icon-button"
          aria-label="Close dialog"
          disabled={busy}
          onClick={onClose}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      <div className="modal-body">{children}</div>
      {footer && <footer className="modal-footer">{footer}</footer>}
    </dialog>,
    document.body,
  );
}
