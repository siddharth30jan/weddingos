import Link from "next/link";
import type { AttentionCardProps, DueTone } from "./types";
import { DUE_TEXT } from "./tones";

const DOT: Record<DueTone, string> = {
  overdue: "bg-danger",
  today: "bg-[#C98A2B]",
  soon: "bg-sage",
  normal: "bg-sage",
  none: "bg-line",
  done: "bg-line",
};

/** "Needs attention" on the dashboard overview (design: Dashboard board). Pure presentation. */
export function AttentionCard(p: AttentionCardProps) {
  return (
    <section className="min-w-0 rounded-[22px] border border-[#E6DCCB] bg-cream p-6" aria-labelledby="attention-title">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2 id="attention-title" className="m-0 font-serif text-[28px] font-semibold leading-[1.1]">
          {p.title}
        </h2>
        <Link href={p.link.href} className="text-sm font-medium">
          {p.link.label}
        </Link>
      </div>
      {p.rows.length ? (
        <ul className="m-0 list-none p-0">
          {p.rows.map((r) => (
            <li key={r.id} className="flex items-start gap-3 border-t border-[#ECE3D3] py-[11px]">
              <span aria-hidden="true" className={`mt-1.5 h-2.5 w-2.5 flex-none rounded-full ${DOT[r.dueTone]}`} />
              <span className="min-w-0 flex-1">
                <Link href={r.href} className="font-medium text-ink no-underline hover:text-olive hover:underline">
                  {r.title}
                </Link>
                <span className={`block text-[13px] ${DUE_TEXT[r.dueTone]}`}>{r.meta}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0 mt-2 text-muted">
          {p.empty.body}{" "}
          {p.empty.link && (
            <Link href={p.empty.link.href} className="font-semibold">
              {p.empty.link.label}
            </Link>
          )}
        </p>
      )}
    </section>
  );
}
