import { useEffect, type RefObject } from "react";

/** Content is visible by default; animation is progressive enhancement only. */
export function useSectionReveal(root: RefObject<HTMLElement>) {
  useEffect(() => {
    if (!root.current || !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("section-reveal");
          observer.unobserve(entry.target);
        }
      }
    }, { threshold: 0.08 });
    root.current.querySelectorAll("section:not(#home)").forEach(section => observer.observe(section));
    return () => observer.disconnect();
  }, [root]);
}
