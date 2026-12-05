import type { HowItWorksProps } from "./types";
import { toneSolid } from "./tones";

export function HowItWorks({ title, steps }: HowItWorksProps) {
  return (
    <section id="how" className="scroll-mt-4 bg-sand">
      <div className="mx-auto max-w-[1200px] px-4 py-20 sm:px-6 sm:py-[104px]">
        <h2 className="m-0 font-serif text-[clamp(2.4rem,6vw,3.375rem)] font-medium leading-[1.05]">{title}</h2>
        <ol className="mt-[52px] grid list-none grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-9 p-0">
          {steps.map((s) => (
            <li key={s.label}>
              <div
                className={`flex h-[52px] w-[52px] items-center justify-center rounded-full font-serif text-2xl ${toneSolid[s.tone]}`}
              >
                {s.label}
              </div>
              <h3 className="mb-1.5 mt-[18px] text-lg font-semibold">{s.title}</h3>
              <p className="m-0 text-[15px] text-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
