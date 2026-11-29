import { useState } from "react";
import { ArrowDown } from "lucide-react";

export function HeroSection() {
  const [missing, setMissing] = useState(false);
  return (
    <section
      id="home"
      aria-labelledby="welcome-heading"
      className="hero-section relative isolate flex min-h-[100svh] items-end justify-center overflow-hidden px-6 pb-[clamp(4rem,12svh,8rem)] pt-32 text-center"
    >
      {!missing && (
        <picture>
          <source
            type="image/webp"
            srcSet="/images/church-hero-640.webp 640w, /images/church-hero-960.webp 960w, /images/church-hero-1448.webp 1448w"
            sizes="(max-aspect-ratio: 4/3) 134vh, 100vw"
          />
          <img
            src="/images/church-hero.png"
            alt="The sanctuary of IRM Cupang, with pews facing the cross and pulpit"
            width={1448}
            height={1086}
            fetchPriority="high"
            decoding="async"
            onError={() => setMissing(true)}
            className="absolute inset-0 -z-30 h-full w-full object-cover object-center"
          />
        </picture>
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-20 hero-image-overlay"
      />
      <div className="hero-welcome w-full max-w-7xl">
        <h1
          id="welcome-heading"
          className="hero-title font-sans text-display font-black leading-tight tracking-[-0.02em] text-brand-primary-foreground"
        >
          Welcome to IRM Cupang!
        </h1>
        <p className="hero-title  text-lg text-brand-primary-foreground sm:text-3xl">
          To God be the Glory
        </p>
        <a className="hero-learn-more" href="#foundation">
          Learn more <ArrowDown size={20} aria-hidden="true" />
        </a>
        {missing && (
          <p className="mt-6 text-sm text-background">
            Church photograph is currently unavailable.
          </p>
        )}
      </div>
    </section>
  );
}
