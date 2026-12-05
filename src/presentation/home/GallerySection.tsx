import { Container, SectionHeading } from "./primitives";
import type { GalleryProps } from "./types";
import { toneSolid } from "./tones";

export function GallerySection({ title, intro, points }: GalleryProps) {
  return (
    <section id="gallery" className="scroll-mt-4">
      <Container className="flex flex-wrap items-center gap-14">
        <div
          aria-hidden="true"
          className="grid min-w-0 flex-[1_1_440px] grid-cols-3 gap-3 [grid-auto-rows:96px] sm:[grid-auto-rows:120px]"
        >
          <div className="row-span-2 rounded-[100px_100px_16px_16px] bg-olive" />
          <div className="rounded-2xl bg-blush" />
          <div className="row-span-2 rounded-2xl bg-terracotta" />
          <div className="rounded-full bg-sage" />
          <div className="rounded-2xl bg-sand" />
          <div className="rounded-2xl bg-sage-soft" />
          <div className="rounded-[16px_16px_100px_100px] bg-gold" />
        </div>

        <div className="min-w-0 flex-[1_1_420px]">
          <SectionHeading title={title} />
          <p className="mt-5 text-[17px] text-muted">{intro}</p>
          <ul className="mt-7 flex list-none flex-col gap-3.5 p-0 text-base">
            {points.map((p) => (
              <li key={p.who} className="flex items-baseline gap-3.5">
                <span aria-hidden="true" className={`h-2.5 w-2.5 flex-none rounded-full ${toneSolid[p.tone]}`} />
                <span>
                  <strong className="font-semibold">{p.who}</strong> {p.text}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
