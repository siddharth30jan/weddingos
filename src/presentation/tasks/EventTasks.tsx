"use client";

import Link from "next/link";
import { AlertCircleIcon } from "../auth/icons";
import { DUE_TEXT } from "./tones";
import type { EventTasksProps } from "./types";

/** The event page's Tasks tab (design: the Tasks card on "Event · Sangeet"). Pure presentation. */
export function EventTasks(p: EventTasksProps) {
  return (
    <section className="min-w-0 rounded-[22px] border border-[#E6DCCB] bg-cream p-6" aria-labelledby="event-tasks-title">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="event-tasks-title" className="m-0 font-serif text-[28px] font-semibold leading-[1.1]">
          {p.title}
        </h2>
        <span className="text-[13px] text-muted">{p.summary}</span>
      </div>

      {p.problem && (
        <div role="alert" className="mt-4 flex gap-3 rounded-[14px] border border-alert-error-line bg-alert-error-bg p-4 text-sm text-alert-error-text">
          <AlertCircleIcon className="mt-px flex-none" />
          <span>{p.problem}</span>
        </div>
      )}

      {p.rows.length ? (
        <ul className="m-0 mt-3 list-none p-0">
          {p.rows.map((r) => (
            <li key={r.id} className="flex items-center gap-3.5 border-t border-[#ECE3D3] py-[11px]">
              <input
                type="checkbox"
                checked={r.done}
                disabled={!p.canToggle}
                // While saving it stays focusable (aria-disabled), so keyboard focus isn't lost.
                aria-disabled={p.busy === r.id || undefined}
                aria-label={p.toggleLabel(r.title, r.done)}
                onChange={(e) => {
                  if (p.busy !== r.id) p.onToggle(r.id, e.target.checked);
                }}
                className="h-[18px] w-[18px] flex-none cursor-pointer accent-olive disabled:cursor-not-allowed aria-disabled:opacity-60"
              />
              <Link href={r.href} className={`min-w-0 flex-1 break-words no-underline hover:underline ${r.done ? "text-muted line-through" : "text-ink"}`}>
                {r.title}
              </Link>
              <span className={`flex-none text-[13px] ${DUE_TEXT[r.dueTone]}`}>{r.meta}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0 mt-3 text-muted">{p.empty}</p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-4">
        {p.add && (
          <Link
            href={p.add.href}
            className="inline-flex h-10 items-center rounded-full bg-olive px-4 text-sm font-semibold text-white no-underline hover:bg-olive-deep hover:text-white"
          >
            + {p.add.label}
          </Link>
        )}
        <Link href={p.all.href} className="text-sm font-medium">
          {p.all.label}
        </Link>
      </div>
    </section>
  );
}
