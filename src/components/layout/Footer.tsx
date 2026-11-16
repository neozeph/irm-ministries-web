import { Facebook, ArrowUpRight } from "lucide-react";
import { publicNavigation } from "../../content/publicContent";

export function Footer() {
  return (
    <footer className="landing-footer bg-brand-primary-dark px-6 pb-7 pt-16 text-background md:px-10 md:pt-20">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-12 pb-14 md:grid-cols-[1.3fr_1fr] md:gap-20">
          <blockquote className="max-w-xl">
            <p className="font-editorial text-3xl italic text-text-inverse-muted leading-relaxed md:text-4xl">
              &ldquo;Let all that you do be done in love.&rdquo;
            </p>
            <cite className="mt-5 block text-sm not-italic text-text-inverse-muted">
              1 Corinthians 16:14
            </cite>
          </blockquote>
          <div>
            <a href="#home" className="font-editorial text-2xl font-bold">
              IRM Cupang
            </a>
            <p className="mt-3 text-sm text-text-inverse-muted">
              Cupang, Pandi, Bulacan
            </p>
            <nav
              aria-label="Footer navigation"
              className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-sm"
            >
              {publicNavigation.slice(1).map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="py-2 underline-offset-4 hover:underline"
                >
                  {item.label}
                </a>
              ))}
            </nav>
            <a
              href="https://www.facebook.com/CupangIRMEC"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex min-h-11 items-center gap-3 text-sm underline-offset-4 hover:underline"
            >
              <Facebook size={19} aria-hidden="true" />
              Follow us on Facebook
              <ArrowUpRight size={15} aria-hidden="true" />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>
        </div>
        <div className="flex flex-wrap justify-between gap-3 border-t border-brand-primary-light/25 pt-6 text-xs text-text-inverse-muted">
          <small>&copy; {new Date().getFullYear()} IRM Cupang</small>
          <span>Growing together in faith.</span>
        </div>
      </div>
    </footer>
  );
}
