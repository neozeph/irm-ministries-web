import { publicNavigation } from "../../content/publicContent";

export function MobileNavigation({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <div
      className={
        "landing-mobile-disclosure grid transition-[grid-template-rows,opacity] duration-200 lg:hidden " +
        (open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")
      }
      aria-hidden={!open}
      {...(!open ? { inert: "" } : {})}
    >
      <div className="min-h-0 overflow-hidden">
        <nav
          id="landing-mobile-menu"
          aria-label="Mobile navigation"
          className="max-h-[calc(100svh-5rem)] overflow-y-auto border-t border-brand-primary/15 bg-background px-6 py-4 text-brand-primary"
        >
          {publicNavigation.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={onClose}
              tabIndex={open ? undefined : -1}
              className="block min-h-12 rounded px-3 py-3 text-sm font-medium hover:bg-brand-secondary"
            >
              {item.label}
            </a>
          ))}
        </nav>
      </div>
    </div>
  );
}
