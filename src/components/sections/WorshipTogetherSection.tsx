import { useState } from "react";
import { worshipSchedule } from "../../content/publicContent";
import { SectionHeading } from "../../ui/SectionHeading";

export function WorshipTogetherSection() {
  const [missing, setMissing] = useState(false);
  return (
    <section
      id="worship"
      aria-labelledby="worship-heading"
      className="grid bg-brand-primary lg:grid-cols-2"
    >
      <div className="group relative min-h-80 overflow-hidden bg-brand-primary-dark sm:min-h-[28rem] lg:min-h-[42rem]">
        {!missing && (
          <img
            src="/images/worship.jpg"
            alt="The congregation worshipping inside IRM Cupang"
            width={1206}
            height={625}
            loading="lazy"
            decoding="async"
            onError={() => setMissing(true)}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.025]"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-brand-primary/45"
        />
        {missing && (
          <p className="absolute inset-0 grid place-items-center p-10 text-center text-background">
            Church photograph is currently unavailable.
          </p>
        )}
      </div>
      <div className="bg-brand-primary-dark px-6 py-16 text-background md:px-12 lg:px-14 lg:py-20 xl:px-20">
        <SectionHeading id="worship-heading" tone="light">
          Worship Together
        </SectionHeading>
        <dl className="mt-10">
          {worshipSchedule.map((service) => (
            <div
              key={service.title}
              className="border-t border-brand-primary-light/30 py-6"
            >
              <dt className="text-lg font-semibold">{service.title}</dt>
              <dd className="mt-2 max-w-md text-base leading-relaxed text-text-inverse">
                {service.time}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
