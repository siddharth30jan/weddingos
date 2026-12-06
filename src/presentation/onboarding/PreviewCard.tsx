import type { PreviewCardProps } from "./types";

/** The live "Meera & Aarav · dates · city" card on the olive panel. */
export function PreviewCard({ label, names, meta }: PreviewCardProps) {
  return (
    <div
      aria-hidden="true"
      className="mt-8 max-w-[340px] rounded-[20px] bg-cream px-6 py-[22px] text-ink shadow-[0_24px_48px_rgba(47,58,28,0.25)]"
    >
      <p className="m-0 text-xs font-semibold tracking-[0.08em] text-terracotta-text">{label}</p>
      <p className="m-0 mt-2 break-words font-serif text-[32px] font-semibold leading-[1.1]">{names}</p>
      <p className="m-0 mt-1.5 text-sm text-muted">{meta}</p>
    </div>
  );
}

/** The "Save the date" block on the confirmation screen's olive panel. */
export function SaveTheDate({ eyebrow, names, lines }: { eyebrow: string; names: string; lines: string[] }) {
  return (
    <div>
      <p className="m-0 text-xs font-semibold tracking-[0.1em] text-sage-tint">{eyebrow}</p>
      <p className="m-0 mt-3 max-w-[400px] break-words font-serif text-[clamp(2.5rem,6vw,3.5rem)] leading-[1.02]">{names}</p>
      {lines.map((line, i) => (
        <p key={i} className={`m-0 ${i === 0 ? "mt-3.5 text-base" : "mt-1.5 text-[15px]"} text-on-olive`}>
          {line}
        </p>
      ))}
    </div>
  );
}
