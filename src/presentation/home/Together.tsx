import { Container, SectionHeading } from "./primitives";
import type { TogetherProps } from "./types";
import { toneRowTint, toneSolid } from "./tones";

export function Together({ title, paragraphs, cardTitle, members }: TogetherProps) {
  return (
    <section id="together" data-surface="dark" className="scroll-mt-4 bg-olive-deep text-cream">
      <Container className="flex flex-wrap items-center gap-16">
        <div className="min-w-0 flex-[1_1_420px]">
          <SectionHeading title={title} emphasisClassName="text-sage-soft" />
          {paragraphs.map((p, i) => (
            <p key={i} className={`${i === 0 ? "mt-[22px]" : "mt-[18px]"} max-w-[460px] text-[17px] text-on-deep`}>
              {p}
            </p>
          ))}
        </div>

        <div data-surface="light" className="min-w-0 flex-[1_1_420px] rounded-3xl bg-cream p-6 text-ink sm:p-7">
          <h3 className="mb-3.5 mt-0 font-serif text-2xl font-semibold">{cardTitle}</h3>
          <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-[15px]">
            {members.map((m) => (
              <li key={m.name} className={`flex items-center gap-3.5 rounded-[14px] px-3.5 py-3 ${toneRowTint[m.tone]}`}>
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
      </Container>
    </section>
  );
}
