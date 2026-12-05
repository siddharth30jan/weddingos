import type { TogetherProps } from "./types";
import type { Tone } from "./types";
import { toneSolid } from "./tones";

/** Light row background that pairs with each avatar colour. */
const rowTint: Record<Tone, string> = {
  olive: "bg-sage-tint",
  sage: "bg-sage-tint",
  blush: "bg-blush-tint",
  terracotta: "bg-blush-tint",
  sand: "bg-sand",
  gold: "bg-sand",
};

export function Together({ titleStart, titleEmphasis, titleEnd, paragraphs, cardTitle, members }: TogetherProps) {
  return (
    <section id="together" className="scroll-mt-4 bg-olive-deep text-cream">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-16 px-4 py-20 sm:px-6 sm:py-[104px]">
        <div className="min-w-0 flex-[1_1_420px]">
          <h2 className="m-0 font-serif text-[clamp(2.4rem,6vw,3.375rem)] font-medium leading-[1.05]">
            {titleStart} <em className="text-sage-soft">{titleEmphasis}</em> {titleEnd}
          </h2>
          {paragraphs.map((p, i) => (
            <p key={i} className={`${i === 0 ? "mt-[22px]" : "mt-[18px]"} max-w-[460px] text-[17px] text-on-deep`}>
              {p}
            </p>
          ))}
        </div>

        <div className="min-w-0 flex-[1_1_420px] rounded-3xl bg-cream p-6 text-ink sm:p-7">
          <div className="mb-3.5 font-serif text-2xl font-semibold">{cardTitle}</div>
          <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-[15px]">
            {members.map((m) => (
              <li key={m.name} className={`flex items-center gap-3.5 rounded-[14px] px-3.5 py-3 ${rowTint[m.tone]}`}>
                <span
                  aria-hidden="true"
                  className={`flex h-9 w-9 flex-none items-center justify-center rounded-full text-[13px] font-semibold ${toneSolid[m.tone]}`}
                >
                  {m.initials}
                </span>
                <span className="flex-1">{m.name}</span>
                <span className={m.isOwner ? "font-semibold text-olive-text" : "text-muted"}>{m.access}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
