import { Container, SectionHeading } from "./primitives";
import type { GuestsProps } from "./types";

export function GuestsSection({ title, intro, steps }: GuestsProps) {
  return (
    <section id="guests" className="scroll-mt-4 bg-blush-tint">
      <Container>
        <SectionHeading title={title} className="max-w-[680px]" />
        <p className="mt-5 max-w-[580px] text-[17px] text-blush-text">{intro}</p>

        <ol className="m-0 mt-14 grid list-none grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-5 p-0">
          {steps.map((s) => (
            <li key={s.label} className="rounded-[22px] bg-cream p-[30px]">
              <div aria-hidden="true" className="font-serif text-[44px] leading-none text-terracotta-text">
                {s.label}
              </div>
              <h3 className="mb-1.5 mt-4 text-lg font-semibold">{s.title}</h3>
              <p className="m-0 text-[15px] text-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
