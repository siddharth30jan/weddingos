import type { FeaturesProps } from "./types";
import { toneBodyText, toneTint } from "./tones";

export function Features({ titleStart, titleEmphasis, intro, tiles }: FeaturesProps) {
  return (
    <section id="features" className="scroll-mt-4 bg-cream">
      <div className="mx-auto max-w-[1200px] px-4 py-20 sm:px-6 sm:py-[104px]">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 className="m-0 max-w-[620px] font-serif text-[clamp(2.4rem,6vw,3.375rem)] font-medium leading-[1.05]">
            {titleStart} <em className="text-terracotta-text">{titleEmphasis}</em>
          </h2>
          <p className="m-0 max-w-[380px] text-[17px] text-muted">{intro}</p>
        </div>

        <div className="mt-14 grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-[18px]">
          {tiles.map((f) => (
            <div key={f.title} className={`min-h-[190px] rounded-[22px] p-7 ${toneTint[f.tone]}`}>
              <h3 className="mb-2 mt-0 font-serif text-[28px] font-semibold leading-tight">{f.title}</h3>
              <p className={`m-0 text-[15px] ${toneBodyText[f.tone]}`}>{f.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
