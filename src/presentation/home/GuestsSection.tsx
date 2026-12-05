import type { GuestsProps } from "./types";

export function GuestsSection({ title, intro, steps }: GuestsProps) {
  return (
    <section id="guests" className="scroll-mt-4 bg-blush-tint">
      <div className="mx-auto max-w-[1200px] px-4 py-20 sm:px-6 sm:py-[104px]">
        <h2 className="m-0 max-w-[680px] font-serif text-[clamp(2.4rem,6vw,3.375rem)] font-medium leading-[1.05]">
          {title}
        </h2>
        <p className="mt-5 max-w-[580px] text-[17px] text-[#4A3A33]">{intro}</p>

        <div className="mt-14 grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-5">
          {steps.map((s) => (
            <div key={s.label} className="rounded-[22px] bg-cream p-[30px]">
              <div className="font-serif text-[44px] leading-none text-terracotta-text">{s.label}</div>
              <h3 className="mb-1.5 mt-4 text-lg font-semibold">{s.title}</h3>
              <p className="m-0 text-[15px] text-muted">{s.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
