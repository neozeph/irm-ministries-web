import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MoreHorizontal, Eye, Pencil, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
export function MemberActions({
  name,
  viewHref,
  onView,
  onEdit,
  onDelete,
}: {
  name: string;
  viewHref?: string;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [position, setPosition] = useState<{ top: number; left: number }>();
  const trigger = useRef<HTMLButtonElement>(null),
    menu = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!position) return;
    menu.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus({ preventScroll: true });
    const close = (event: Event) => {
      if (
        event.type === "scroll" &&
        menu.current?.contains(event.target as Node)
      )
        return;
      if (
        event.type !== "pointerdown" ||
        (!menu.current?.contains(event.target as Node) &&
          !trigger.current?.contains(event.target as Node))
      )
        setPosition(undefined);
    };
    document.addEventListener("pointerdown", close);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("pointerdown", close);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [position]);
  const open = () => {
    const rect = trigger.current!.getBoundingClientRect();
    setPosition({
      top: Math.max(8, Math.min(rect.bottom + 4, window.innerHeight - 160)),
      left: Math.max(8, Math.min(rect.right - 160, window.innerWidth - 168)),
    });
  };
  const act = (action: () => void) => {
    setPosition(undefined);
    trigger.current?.focus();
    action();
  };
  return (
    <>
      <button
        ref={trigger}
        className="shell-icon-button"
        type="button"
        aria-label={`Actions for ${name}`}
        aria-haspopup="menu"
        aria-expanded={!!position}
        aria-controls={position ? id : undefined}
        onClick={() => (position ? setPosition(undefined) : open())}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            open();
          }
        }}
      >
        <MoreHorizontal size={18} aria-hidden="true" />
      </button>
      {position &&
        createPortal(
          <div
            ref={menu}
            id={id}
            role="menu"
            aria-label={`Actions for ${name}`}
            className="member-action-menu"
            style={{ top: position.top, left: position.left }}
            onKeyDown={(e) => {
              const items = Array.from(
                menu.current!.querySelectorAll<HTMLElement>(
                  '[role="menuitem"]',
                ),
              );
              const index = items.indexOf(
                document.activeElement as HTMLElement,
              );
              if (e.key === "Escape") {
                e.preventDefault();
                setPosition(undefined);
                trigger.current?.focus();
              }
              if (e.key === "Tab") {
                e.preventDefault();
                setPosition(undefined);
                const controls = Array.from(
                  document.querySelectorAll<HTMLElement>(
                    'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex="0"]',
                  ),
                ).filter(
                  (control) =>
                    !menu.current?.contains(control) &&
                    !control.closest("[hidden],[inert]") &&
                    getComputedStyle(control).display !== "none",
                );
                const next =
                  controls[
                    controls.indexOf(trigger.current!) + (e.shiftKey ? -1 : 1)
                  ];
                (next ?? trigger.current)?.focus();
              }
              if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
                e.preventDefault();
                items[
                  e.key === "Home"
                    ? 0
                    : e.key === "End"
                      ? items.length - 1
                      : (index +
                          (e.key === "ArrowDown" ? 1 : -1) +
                          items.length) %
                        items.length
                ].focus();
              }
            }}
          >
            {viewHref ? (
              <Link
                role="menuitem"
                to={viewHref}
                onClick={() => setPosition(undefined)}
              >
                <Eye size={16} aria-hidden="true" /> View
              </Link>
            ) : (
              <button type="button" role="menuitem" onClick={() => act(onView)}>
                <Eye size={16} aria-hidden="true" /> View
              </button>
            )}
            <button type="button" role="menuitem" onClick={() => act(onEdit)}>
              <Pencil size={16} aria-hidden="true" /> Edit
            </button>
            <button
              type="button"
              role="menuitem"
              className="text-destructive"
              onClick={() => act(onDelete)}
            >
              <Trash2 size={16} aria-hidden="true" /> Delete
            </button>
          </div>,
          document.body,
        )}
    </>
  );
}
