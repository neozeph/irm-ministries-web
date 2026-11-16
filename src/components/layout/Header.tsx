import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { publicNavigation } from "../../content/publicContent";
import { MobileNavigation } from "./MobileNavigation";

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [logoMissing, setLogoMissing] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    };

    const outside = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !header.current?.contains(event.target)
      )
        setOpen(false);
    };
    const desktop = window.matchMedia("(min-width: 1024px)");
    const resize = () => {
      if (desktop.matches) setOpen(false);
    };
    document.addEventListener("keydown", close);
    document.addEventListener("pointerdown", outside);
    desktop.addEventListener("change", resize);
    return () => {
      document.removeEventListener("keydown", close);
      document.removeEventListener("pointerdown", outside);
      desktop.removeEventListener("change", resize);
    };
  }, [open]);

  const closeMenu = () => {
    setOpen(false);
    toggle.current?.focus();
  };

  return (
    <header
      ref={header}
      className={
        "landing-header border-b border-transparent fixed inset-x-0 top-0 z-40 transition-[background-color,color,box-shadow] duration-300 " +
        (scrolled || open
          ? "border-brand-primary/10 bg-brand-secondary/95 text-brand-primary shadow-sm backdrop-blur-md"
          : "bg-transparent text-brand-primary-foreground")
      }
    >
      <div className="mx-auto flex min-h-20 max-w-7xl items-center justify-between gap-5 px-6 md:px-10">
        <a
          href="#home"
          onClick={() => setOpen(false)}
          aria-label="IRM Cupang home"
          className="flex min-w-0 items-center gap-3 font-serif text-xl font-bold sm:text-2xl"
        >
          {!logoMissing && (
            <img
              src="/images/irm-logo.png"
              width={48}
              height={48}
              alt=""
              onError={() => setLogoMissing(true)}
              className="h-11 w-11 shrink-0 object-contain"
            />
          )}
          IRM Cupang
        </a>
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-7 text-sm font-medium lg:flex"
        >
          {publicNavigation.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="py-3 underline-offset-8 hover:underline"
            >
              {item.label}
            </a>
          ))}
        </nav>
        <button
          ref={toggle}
          type="button"
          aria-controls="landing-mobile-menu"
          aria-expanded={open}
          className="flex min-h-11 items-center gap-2 rounded border border-current/40 px-3 text-sm lg:hidden"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? (
            <X size={19} aria-hidden="true" />
          ) : (
            <Menu size={19} aria-hidden="true" />
          )}
          {open ? "Close" : "Menu"}
        </button>
      </div>
      <MobileNavigation open={open} onClose={closeMenu} />
    </header>
  );
}
