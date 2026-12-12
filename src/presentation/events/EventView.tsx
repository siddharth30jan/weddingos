"use client";

import Link from "next/link";
import { useRef, type MouseEvent } from "react";
import { useFocusOnce } from "../shared/useFocusOnce";
import { EventTasks } from "../tasks/EventTasks";
import { EventFormPanel } from "./EventFormPanel";
import { NoticeBanner } from "./NoticeBanner";
import { ScheduleEditor } from "./ScheduleEditor";
import type { EventViewProps, TabLink } from "./types";

/** Plain clicks switch in place; Ctrl/Cmd/middle clicks still open the address in a new tab. */
const inPlace = (onSelect: () => void) => (e: MouseEvent<HTMLAnchorElement>) => {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  onSelect();
};

function TabLinkView({ link, className }: { link: TabLink; className?: string }) {
  return (
    <a href={link.href} onClick={inPlace(link.onSelect)} className={className}>
      {link.label}
    </a>
  );
}

const card = "min-w-0 rounded-[22px] border border-[#E6DCCB] bg-cream p-6";
const cardTitle = "m-0 font-serif text-[26px] font-semibold leading-[1.1]";

/** One event's page (design: "Event · Sangeet"): header, section tabs, overview or schedule. Pure presentation. */
export function EventView(p: EventViewProps) {
  const editButton = useRef<HTMLButtonElement>(null);
  useFocusOnce(p.editFocusKey, () => editButton.current?.focus());

  return (
    <div className="flex flex-col gap-[22px]">
      <nav aria-label="Breadcrumb" className="text-sm">
        <Link href={p.breadcrumb.parent.href}>{p.breadcrumb.parent.label}</Link>
        <span className="text-hint" aria-hidden="true">
          {" / "}
        </span>
        <span aria-current="page">{p.breadcrumb.current}</span>
      </nav>

      {p.form ? (
        <>
          {/* The page keeps its heading while the form replaces the header. */}
          <h1 className="sr-only">{p.name}</h1>
          <EventFormPanel {...p.form} />
        </>
      ) : (
        <header className="relative flex flex-wrap items-center justify-between gap-5 overflow-hidden rounded-[26px] bg-blush-tint px-6 py-7 sm:px-8">
          <div
            aria-hidden="true"
            className="absolute right-[140px] top-[-50px] hidden h-[260px] w-[180px] rounded-t-[90px] border-[1.5px] border-b-0 border-[#D9A896] sm:block"
          />
          <div className="relative min-w-0">
            <h1 className="m-0 break-words font-serif text-[clamp(2.4rem,6vw,3rem)] font-medium leading-[1.05]">{p.name}</h1>
            <p className="m-0 mt-1.5 text-blush-text">{p.meta}</p>
          </div>
          <div className="relative flex flex-wrap gap-2.5">
          {p.edit && (
            <button
              ref={editButton}
              type="button"
              onClick={p.edit.onOpen}
              className="relative h-[42px] cursor-pointer rounded-full border border-line-strong bg-cream px-4 text-sm font-medium text-ink hover:border-olive"
            >
              {p.edit.label}
            </button>
          )}
          {p.addTask && (
            <Link
              href={p.addTask.href}
              className="inline-flex h-[42px] items-center rounded-full bg-olive px-4 text-sm font-semibold text-white no-underline hover:bg-olive-deep hover:text-white"
            >
              {p.addTask.label}
            </Link>
          )}
          </div>
        </header>
      )}

      <div role="status" aria-live="polite">
        {p.notice && <NoticeBanner {...p.notice} />}
      </div>

      <nav aria-label={p.tabs.label} className="max-w-full self-start overflow-x-auto rounded-[28px] bg-[#EDE5D6] p-1.5">
        <ul className="m-0 flex list-none flex-nowrap gap-1.5 p-0 sm:flex-wrap">
          {p.tabs.items.map((t) => (
            <li key={t.key}>
              {t.href && t.onSelect ? (
                <a
                  href={t.href}
                  onClick={inPlace(t.onSelect)}
                  aria-current={t.current ? "page" : undefined}
                  className={`block whitespace-nowrap rounded-full px-4 py-2.5 text-sm no-underline ${
                    t.current ? "bg-cream font-semibold text-ink hover:text-ink" : "text-muted hover:text-ink"
                  }`}
                >
                  {t.label}
                </a>
              ) : (
                <span aria-disabled="true" className="flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2.5 text-sm text-muted/70">
                  {t.label}
                  <span className="rounded-full bg-page px-2 py-0.5 text-[11px] font-medium text-muted">{p.tabs.soonLabel}</span>
                </span>
              )}
            </li>
          ))}
        </ul>
      </nav>

      {p.tab === "schedule" ? (
        <ScheduleEditor {...p.schedule} />
      ) : p.tab === "tasks" ? (
        <EventTasks {...p.tasks} />
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] gap-4">
          <section className={card}>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className={cardTitle}>{p.overview.schedule.title}</h2>
              {p.overview.schedule.editLink && <TabLinkView link={p.overview.schedule.editLink} className="text-sm" />}
            </div>
            {p.overview.schedule.rows.length ? (
              <ol className="m-0 mt-3 list-none p-0">
                {p.overview.schedule.rows.map((r) => (
                  <li key={r.id} className="flex items-center gap-3.5 border-t border-[#ECE3D3] py-[11px]">
                    <strong className="w-16 flex-none font-semibold">{r.time}</strong>
                    <span className="min-w-0 break-words">{r.title}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="m-0 mt-3 text-muted">
                {p.overview.schedule.empty}{" "}
                {p.overview.schedule.emptyLink && <TabLinkView link={p.overview.schedule.emptyLink} className="font-semibold" />}
              </p>
            )}
          </section>

          <section className={card}>
            <h2 className={cardTitle}>{p.overview.details.title}</h2>
            <dl className="m-0 mt-3">
              {p.overview.details.rows.map((r) => (
                <div key={r.label} className="flex flex-wrap gap-x-3.5 border-t border-[#ECE3D3] py-[11px]">
                  <dt className="w-24 flex-none text-sm text-muted">{r.label}</dt>
                  <dd className="m-0 min-w-0 flex-1 whitespace-pre-line break-words">{r.value}</dd>
                </div>
              ))}
            </dl>
          </section>

          {/* "+ Add task" is in the header already. */}
          <EventTasks {...p.tasks} add={undefined} />

          <section className={`${card} border-dashed border-line-strong bg-transparent`}>
            <h2 className={cardTitle}>{p.overview.later.title}</h2>
            <p className="m-0 mt-2 text-muted">{p.overview.later.body}</p>
          </section>
        </div>
      )}
    </div>
  );
}
