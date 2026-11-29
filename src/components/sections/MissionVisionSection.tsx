import { coreValues } from "../../content/publicContent";
import { SectionHeading } from "../../ui/SectionHeading";

export function MissionVisionSection() {
  return <section id="foundation" tabIndex={-1} aria-labelledby="foundation-heading" className="bg-background px-6 py-20 md:px-10 md:py-28">
    <div className="mx-auto max-w-7xl">
      <SectionHeading id="foundation-heading" className="max-w-2xl">Our Foundation</SectionHeading>
      <div className="mt-12 grid gap-10 border-t border-brand-primary/20 pt-10 md:grid-cols-[1.3fr_1fr] md:gap-20">
        <article><h3 className="font-editorial text-2xl font-bold text-brand-primary">Mission</h3>
          <p className="mt-5 max-w-2xl font-editorial text-editorial leading-relaxed text-brand-primary">We exist to glorify God by obeying the Great Commandment and fulfilling the Great Commission.</p>
        </article>
        <article className="md:border-l md:border-brand-primary/20 md:pl-12"><h3 className="font-editorial text-2xl font-bold text-brand-primary">Vision</h3>
          <p className="mt-5 max-w-lg font-editorial text-editorial leading-relaxed text-brand-primary">Redemption and Transformation of Nations.</p>
        </article>
      </div>
      <div className="mt-14 border-t border-brand-primary/20 pt-8 md:mt-20">
        <h3 className="font-editorial text-2xl font-bold text-brand-primary">Core Values</h3>
        <ul className="mt-6 grid grid-cols-2 gap-x-5 sm:gap-x-10 lg:grid-cols-4">{coreValues.map(value =>
          <li key={value} className="border-b border-brand-primary/15 py-4 text-base font-medium text-brand-primary">{value}</li>
        )}</ul>
      </div>
    </div>
  </section>;
}
