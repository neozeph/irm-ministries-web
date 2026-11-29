import { useEffect, useRef, type RefObject } from "react";
import { X } from "lucide-react";
import { AdminSidebar } from "./AdminSidebar";

export function AdminDrawer({ onClose, returnFocus }: { onClose: () => void; returnFocus: RefObject<HTMLButtonElement> }) {
  const dialog = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    close.current?.focus();
    return () => { document.body.style.overflow = previous; returnFocus.current?.focus(); };
  }, [returnFocus]);
  return <div className="shell-drawer-backdrop" onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div ref={dialog} id="admin-drawer" role="dialog" aria-modal="true" aria-label="Workspace navigation"
      className="shell-drawer" onKeyDown={event => {
        if (event.key === "Escape") { event.preventDefault(); onClose(); }
        if (event.key !== "Tab") return;
        const elements = dialog.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex="0"]');
        if (!elements?.length) return;
        const first = elements[0], last = elements[elements.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }}>
      <AdminSidebar onNavigate={onClose} headerAction={<button ref={close} className="shell-icon-button shell-drawer-close" type="button" aria-label="Close navigation" onClick={onClose}><X size={21} aria-hidden="true" /></button>} />
    </div>
  </div>;
}
