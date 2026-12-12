import Link from "next/link";
import { toneClass } from "./tones";
import type { UpcomingEventsCardProps } from "./types";

/** "Upcoming events" on the dashboard overview (design: Dashboard board). Pure presentation. */
export function UpcomingEventsCard(p: UpcomingEventsCardProps) {
  return (
    <section className="min-w-0 rounded-[22px] border border-[#E6DCCB] bg-cream p-6" aria-labelledby="upcoming-title">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2 id="upcoming-title" className="m-0 font-serif text-[28px] font-semibold leading-[1.1]">
          {p.title}
        </h2>
        {p.link && (
          <Link href={p.link.href} className="text-sm font-medium">
            {p.link.label}
          </Link>
        )}
      </div>
      {p.rows.length ? (
        <ul className="m-0 list-none p-0">
          {p.rows.map((r) => {
            const tone = toneClass[r.tone];
            return (
              <li key={r.id} className="flex items-center gap-3.5 border-t border-[#ECE3D3] py-[11px]">
                <span className={`w-14 flex-none rounded-xl py-1.5 text-center text-xs ${tone.badge}`} aria-hidden="true">
                  <span className={tone.sub}>{r.month}</span>
                  <strong className="block text-xl font-semibold">{r.day}</strong>
                </span>
                <span className="min-w-0 flex-1">
                  <Link href={r.href} className="font-semibold text-ink no-underline hover:text-olive hover:underline">
                    {r.name}
                    <span className="sr-only">, {r.dateLabel}</span>
                  </Link>
                  <span className="block text-[13px] text-muted">{r.meta}</span>
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        p.empty && (
          <p className="m-0 mt-2 text-muted">
            {p.empty.body}{" "}
            <Link href={p.empty.link.href} className="font-semibold">
              {p.empty.link.label}
            </Link>
          </p>
        )
      )}
    </section>
  );
}
