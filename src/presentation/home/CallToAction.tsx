import { PillLink, TitleText } from "./primitives";
import type { CallToActionProps } from "./types";

export function CallToAction({ title, intro, primaryCta, secondaryCta }: CallToActionProps) {
  return (
    <section className="mx-auto max-w-[1200px] px-4 py-20 sm:px-6 sm:py-24">
      <div
        data-surface="dark"
        className="relative isolate overflow-hidden rounded-[32px] bg-olive px-6 py-16 text-center text-cream sm:px-8 sm:py-[88px]"
      >
        <div aria-hidden="true" className="absolute -bottom-20 -left-[60px] -z-10 h-60 w-60 rounded-full bg-sage opacity-35" />
        <div
          aria-hidden="true"
          className="absolute -right-10 -top-[60px] -z-10 h-[200px] w-[200px] rounded-full bg-terracotta opacity-55"
        />
        <h2 className="mx-auto my-0 max-w-[720px] font-serif text-[clamp(2.6rem,7vw,4rem)] font-medium leading-[1.02]">
          <TitleText title={title} />
        </h2>
        <p className="mx-auto mt-5 max-w-[480px] text-[17px] text-on-olive">{intro}</p>
        <div className="mt-9 flex flex-wrap justify-center gap-3.5">
          <PillLink link={primaryCta} variant="light" />
          <PillLink link={secondaryCta} variant="outlineOnDark" />
        </div>
      </div>
    </section>
  );
}
