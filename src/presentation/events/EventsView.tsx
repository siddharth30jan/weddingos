"use client";

import Link from "next/link";
import { useRef } from "react";
import { useFocusOnce } from "../shared/useFocusOnce";
import { EventFormPanel } from "./EventFormPanel";
import { NoticeBanner } from "./NoticeBanner";
import { toneClass } from "./tones";
import type { EventCardData, EventsViewProps } from "./types";

const card = "min-w-0 rounded-[22px] border border-[#E6DCCB] bg-cream p-6";
const primaryPill =
  "inline-flex h-[46px] cursor-pointer items-center gap-2 rounded-full border-0 bg-olive px-[22px] text-[15px] font-semibold text-white no-underline transition-colors hover:bg-olive-deep hover:text-white aria-disabled:cursor-not-allowed aria-disabled:opacity-70";
const dayHeading = "m-0 mt-2 text-[13px] font-semibold uppercase tracking-[0.12em] text-olive";

function EventCard({ e }: { e: EventCardData }) {
  const tone = toneClass[e.tone];
  return (
    <article className={`${card} flex flex-wrap items-center gap-6`}>
      <div className={`w-24 flex-none rounded-[18px] py-3.5 text-center ${tone.badge}`} aria-hidden="true">
        <div className="font-serif text-[30px] leading-none">{e.clock}</div>
        <div className={`text-[13px] ${tone.sub}`}>{e.period}</div>
      </div>
      <div className="min-w-0 flex-[1_1_280px]">
        <h3 className="m-0 break-words font-serif text-[30px] font-semibold leading-[1.1]">{e.name}</h3>
        <p className="m-0 mt-1 text-[13px] text-muted">{e.meta}</p>
        {e.description && <p className="m-0 mt-2 whitespace-pre-line break-words text-ink-soft">{e.description}</p>}
      </div>
      <Link
        href={e.href}
        aria-label={e.openAriaLabel}
        className="rounded-full border border-line-strong bg-cream px-[18px] py-[11px] text-[15px] font-medium text-ink no-underline hover:border-olive hover:text-ink"
      >
        {e.openLabel}
      </Link>
    </article>
  );
}

function Timeline({ groups }: { groups: EventsViewProps["groups"] }) {
  return (
    <ol className="m-0 list-none p-0">
      {groups.map((g) => (
        <li key={g.day} className="mb-6 last:mb-0">
          <h2 className={dayHeading}>{g.day}</h2>
          <ol className="m-0 mt-3 list-none border-l-2 border-sage p-0 pl-6">
            {g.events.map((e) => (
              <li key={e.id} className="relative pb-6 last:pb-0">
                <span
                  aria-hidden="true"
                  className="absolute -left-[33px] top-1.5 h-4 w-4 rounded-full border-[3px] border-page bg-olive"
                />
                <p className="m-0 text-[13px] font-semibold text-olive-text">{e.timeRange}</p>
                <h3 className="m-0 mt-0.5 font-serif text-[26px] font-semibold leading-[1.15]">
                  <Link href={e.href} className="text-ink no-underline hover:text-olive hover:underline">
                    {e.name}
                  </Link>
                </h3>
                {e.place && <p className="m-0 text-[13px] text-muted">{e.place}</p>}
                {e.schedule.length > 0 && (
                  <ul className="m-0 mt-2 list-none p-0">
                    {e.schedule.map((s) => (
                      <li key={s.id} className="flex gap-3 py-0.5 text-sm">
                        <span className="w-14 flex-none font-semibold">{s.time}</span>
                        <span className="min-w-0 break-words text-ink-soft">{s.title}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        </li>
      ))}
    </ol>
  );
}

/** Events section (design: "Events" board). List or timeline of the wedding's events. Pure presentation. */
export function EventsView(p: EventsViewProps) {
  // Focus returns to whichever "add" button is showing: "+ New event", or the empty state's.
  const createButton = useRef<HTMLButtonElement>(null);
  const emptyButton = useRef<HTMLButtonElement>(null);
  useFocusOnce(p.createFocusKey, () => (createButton.current ?? emptyButton.current)?.focus());

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="m-0 font-serif text-[clamp(2.25rem,5vw,2.75rem)] font-medium leading-[1.1]">{p.title}</h1>
          <p className="m-0 mt-1 text-muted">{p.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <nav aria-label={p.views.label} className="flex rounded-full bg-[#EDE5D6] p-1">
            {p.views.options.map((o) => (
              <Link
                key={o.key}
                href={o.href}
                replace
                scroll={false}
                aria-current={o.current ? "page" : undefined}
                className={`rounded-full px-4 py-2 text-sm no-underline ${
                  o.current ? "bg-cream font-semibold text-ink hover:text-ink" : "font-medium text-muted hover:text-ink"
                }`}
              >
                {o.label}
              </Link>
            ))}
          </nav>
          {p.create && !p.form && (
            <button
              ref={createButton}
              type="button"
              className={primaryPill}
              aria-disabled={p.create.disabled || undefined}
              aria-describedby={p.create.disabledNote ? "events-limit" : undefined}
              onClick={p.create.disabled ? undefined : p.create.onOpen}
            >
              + {p.create.label}
            </button>
          )}
        </div>
      </header>
      {p.create?.disabledNote && (
        <p id="events-limit" className="m-0 text-sm text-muted">
          {p.create.disabledNote}
        </p>
      )}

      {p.form && <EventFormPanel {...p.form} />}

      <div role="status" aria-live="polite">
        {p.notice && <NoticeBanner {...p.notice} />}
      </div>

      {p.empty ? (
        <section className={`${card} max-w-[640px]`}>
          <h2 className="m-0 font-serif text-[30px] font-semibold leading-[1.1]">{p.empty.title}</h2>
          <p className="m-0 mt-2 text-muted">{p.empty.body}</p>
          {p.empty.cta && !p.form && (
            <button ref={emptyButton} type="button" onClick={p.empty.cta.onClick} className={`${primaryPill} mt-5`}>
              + {p.empty.cta.label}
            </button>
          )}
        </section>
      ) : p.view === "timeline" ? (
        <section className={card} aria-label={p.timelineNote}>
          <Timeline groups={p.groups} />
        </section>
      ) : (
        p.groups.map((g) => (
          <div key={g.day} className="flex flex-col gap-4">
            <h2 className={dayHeading}>{g.day}</h2>
            {g.events.map((e) => (
              <EventCard key={e.id} e={e} />
            ))}
          </div>
        ))
      )}
    </div>
  );
}
