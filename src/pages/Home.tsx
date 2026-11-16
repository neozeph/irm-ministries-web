import { useRef } from "react";
import { useSectionReveal } from "../hooks/useSectionReveal";
import { Header } from "../components/layout/Header";
import { Footer } from "../components/layout/Footer";
import { HeroSection } from "../components/sections/HeroSection";
import { MissionVisionSection } from "../components/sections/MissionVisionSection";
import { WorshipTogetherSection } from "../components/sections/WorshipTogetherSection";
import { PlanYourVisitSection } from "../components/sections/PlanYourVisitSection";

export function Home() {
  const main = useRef<HTMLElement>(null);
  useSectionReveal(main);
  return <div className="landing-page bg-background text-foreground">
    <a className="skip-link" href="#public-content">Skip to content</a>
    <Header />
    <main ref={main} id="public-content" tabIndex={-1}>
      <HeroSection />
      <MissionVisionSection />
      <WorshipTogetherSection />
      <PlanYourVisitSection />
    </main>
    <Footer />
  </div>;
}
