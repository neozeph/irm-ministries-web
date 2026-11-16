import { MapPin } from "lucide-react";
import { worshipSchedule } from "../../content/publicContent";
import { SectionHeading } from "../../ui/SectionHeading";
import { ButtonLink } from "../../ui/ButtonLink";

export function PlanYourVisitSection() {
  return (
    <section
      id="visit"
      aria-labelledby="visit-heading"
      className="bg-brand-secondary px-6 py-20 md:px-10 md:py-28"
    >
      <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
        <div>
          <SectionHeading id="visit-heading" className="max-w-xl">
            We Look Forward to Welcoming You!
          </SectionHeading>
          <p className="mt-7 flex items-center gap-3 text-lg font-medium text-brand-primary">
            <MapPin size={21} aria-hidden="true" />
            Cupang, Pandi, Bulacan
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <ButtonLink to="#worship" variant="secondary">
              Worship schedule
            </ButtonLink>
          </div>
        </div>
        <div className="border-t border-brand-primary/25 pt-7 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-0">
          <h3 className="font-serif text-2xl font-bold text-brand-primary">
            Join us this week
          </h3>
          <dl className="mt-6 space-y-5">
            {worshipSchedule.map((service) => (
              <div key={service.title}>
                <dt className="text-sm font-semibold text-brand-primary">
                  {service.title}
                </dt>
                <dd className="mt-1 text-sm leading-relaxed text-text-secondary">
                  {service.time}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
