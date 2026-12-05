import { Container, SectionHeading } from "./primitives";
import type { FeaturesProps } from "./types";
import { toneBodyText, toneTint } from "./tones";

export function Features({ title, intro, tiles }: FeaturesProps) {
  return (
    <section id="features" className="scroll-mt-4 bg-cream">
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading title={title} emphasisClassName="text-terracotta-text" className="max-w-[620px]" />
          <p className="m-0 max-w-[380px] text-[17px] text-muted">{intro}</p>
        </div>

        <ul className="m-0 mt-14 grid list-none grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-[18px] p-0">
          {tiles.map((f) => (
            <li key={f.title} className={`min-h-[190px] rounded-[22px] p-7 ${toneTint[f.tone]}`}>
              <h3 className="mb-2 mt-0 font-serif text-[28px] font-semibold leading-tight">{f.title}</h3>
              <p className={`m-0 text-[15px] ${toneBodyText[f.tone]}`}>{f.text}</p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
