"use client";

import { useRef } from "react";
import { AlertCircleIcon, CheckIcon, Spinner } from "../auth/icons";
import { useFocusOnce } from "../shared/useFocusOnce";
import { TaskPanel } from "./TaskPanel";
import { DUE_TEXT, TINT } from "./tones";
import type { TaskCardData, TaskColumn, TasksViewProps } from "./types";

const COLUMN_BG: Record<TaskColumn["tone"], string> = {
  sand: "bg-[#EDE5D6]",
  sage: "bg-sage-tint",
  blush: "bg-blush-tint",
  gold: "bg-sand",
};
const filterPill =
  "h-[42px] cursor-pointer rounded-full border border-line bg-cream px-3.5 text-sm font-medium text-ink hover:border-olive aria-pressed:border-[#E2B39C] aria-pressed:bg-[#F2D3C2]";

function Card({ c, onOpen }: { c: TaskCardData; onOpen: (id: string) => void }) {
  return (
    <li
      className={`flex flex-col gap-2.5 rounded-2xl border bg-paper px-4 py-3.5 ${
        c.highlight ? "border-olive shadow-[0_0_0_3px_rgba(78,91,48,0.18)]" : "border-[#E6DCCB]"
      } ${c.done ? "opacity-85" : ""}`}
    >
      <button
        type="button"
        data-task-card={c.id}
        onClick={() => onOpen(c.id)}
        aria-label={c.openLabel}
        aria-busy={c.loading || undefined}
        className="cursor-pointer border-0 bg-transparent p-0 text-left text-[15px] leading-snug text-ink hover:text-olive hover:underline"
      >
        {c.done ? <s className="font-medium text-muted">{c.title}</s> : <strong className="font-semibold">{c.title}</strong>}
        {c.loading && (
          <span className="ml-2 inline-block align-middle">
            <Spinner />
          </span>
        )}
      </button>
      {(c.event || c.priority) && (
        <div className="flex flex-wrap gap-1.5">
          {c.event && <span className="rounded-full bg-sage-tint px-2.5 py-0.5 text-xs font-medium">{c.event}</span>}
          {c.priority && (
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${c.priority.strong ? "bg-[#F2D3C2] text-alert-error-text" : "bg-sand text-sand-label"}`}
            >
              {c.priority.label}
            </span>
          )}
        </div>
      )}
      <div className="flex items-center justify-between gap-2 text-[13px]">
        <span className={DUE_TEXT[c.due.tone]}>{c.due.label}</span>
        {c.assignee && (
          <span
            title={c.assignee.name}
            className={`inline-flex h-[26px] w-[26px] flex-none items-center justify-center rounded-full text-[11px] font-semibold ${TINT[c.assignee.tint]}`}
          >
            <span aria-hidden="true">{c.assignee.initial}</span>
            <span className="sr-only">{c.assignee.name}</span>
          </span>
        )}
      </div>
    </li>
  );
}

/** Tasks section (design: "Tasks" board). Pure presentation. */
export function TasksView(p: TasksViewProps) {
  const createButton = useRef<HTMLButtonElement>(null);
  useFocusOnce(p.createFocusKey, () => createButton.current?.focus());
  useFocusOnce(p.cardFocus?.key, () =>
    p.cardFocus && document.querySelector<HTMLButtonElement>(`[data-task-card="${CSS.escape(p.cardFocus.id)}"]`)?.focus(),
  );
  const f = p.filters;

  const select = (id: string, s: TasksViewProps["filters"]["event"]) => (
    <>
      <label htmlFor={id} className="sr-only">
        {s.label}
      </label>
      <select id={id} value={s.value} onChange={(e) => s.onChange(e.target.value)} className={`${filterPill} max-w-[220px]`}>
        {s.options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </>
  );

  return (
    <div className="flex flex-col gap-[22px]">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="m-0 font-serif text-[clamp(2.25rem,5vw,2.75rem)] font-medium leading-[1.1]">{p.title}</h1>
          <p className="m-0 mt-1 text-muted">
            {p.subtitle.text}
            {p.subtitle.overdue && (
              <>
                {" · "}
                <strong className="font-semibold text-alert-error-text">{p.subtitle.overdue}</strong>
              </>
            )}
          </p>
        </div>
        {!p.panel && (
          <button
            ref={createButton}
            type="button"
            onClick={p.create.onOpen}
            className="inline-flex h-[46px] cursor-pointer items-center gap-2 rounded-full border-0 bg-olive px-[22px] text-[15px] font-semibold text-white hover:bg-olive-deep"
          >
            + {p.create.label}
          </button>
        )}
      </header>

      {p.panel && <TaskPanel {...p.panel} />}

      <div role="status" aria-live="polite">
        {p.notice && (
          <div
            className={`flex items-center gap-3 rounded-2xl border px-[18px] py-3.5 ${
              p.notice.tone === "success" ? "border-sage bg-sage-tint text-olive-deep" : "border-alert-warn-line bg-alert-warn-bg text-alert-warn-text"
            }`}
          >
            <span
              aria-hidden="true"
              className={`flex h-7 w-7 flex-none items-center justify-center rounded-full text-white ${p.notice.tone === "success" ? "bg-olive" : "bg-alert-warn-icon"}`}
            >
              {p.notice.tone === "success" ? <CheckIcon size={16} /> : <AlertCircleIcon size={16} />}
            </span>
            <span className="min-w-0 flex-1">
              <strong className="font-semibold">{p.notice.title}</strong> {p.notice.body}
            </span>
            <button
              type="button"
              aria-label={p.notice.dismissLabel}
              onClick={p.notice.onDismiss}
              className="h-9 w-9 flex-none cursor-pointer rounded-full border-0 bg-transparent text-xl text-current hover:bg-sage-soft"
            >
              ×
            </button>
          </div>
        )}
      </div>

      {p.error && (
        <div role="alert" className="flex gap-3 rounded-[14px] border border-alert-error-line bg-alert-error-bg p-4 text-sm text-alert-error-text">
          <AlertCircleIcon className="mt-px flex-none" />
          <span>{p.error}</span>
        </div>
      )}

      {p.empty ? (
        <section className="max-w-[640px] rounded-[22px] border border-[#E6DCCB] bg-cream p-6">
          <h2 className="m-0 font-serif text-[30px] font-semibold leading-[1.1]">{p.empty.title}</h2>
          <p className="m-0 mt-2 text-muted">{p.empty.body}</p>
        </section>
      ) : (
        <>
          <div role="group" aria-label={f.label} className="flex flex-wrap items-center gap-2.5">
            {select("task-filter-event", f.event)}
            {select("task-filter-assignee", f.assignee)}
            <button type="button" aria-pressed={f.mine.pressed} onClick={f.mine.onToggle} className={filterPill}>
              {f.mine.label}
            </button>
            <button type="button" aria-pressed={f.overdue.pressed} onClick={f.overdue.onToggle} className={filterPill}>
              {f.overdue.label}
            </button>
            {f.clear && (
              <button type="button" onClick={f.clear.onClick} className="h-[42px] cursor-pointer border-0 bg-transparent px-2 text-sm font-medium text-olive underline">
                {f.clear.label}
              </button>
            )}
          </div>

          {p.noMatches && <p className="m-0 text-muted">{p.noMatches}</p>}

          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] items-start gap-4">
            {p.columns.map((col) => (
              <section key={col.key} aria-labelledby={`col-${col.key}`} className={`flex min-w-0 flex-col gap-3 rounded-[22px] p-4 ${COLUMN_BG[col.tone]}`}>
                <div className="flex items-center justify-between">
                  <h2 id={`col-${col.key}`} className="m-0 text-[15px] font-semibold">
                    {col.title}
                  </h2>
                  <span className="rounded-full bg-cream px-2.5 py-0.5 text-xs font-medium">{col.count}</span>
                </div>
                {col.cards.length ? (
                  <ul className="m-0 flex list-none flex-col gap-3 p-0">
                    {col.cards.map((c) => (
                      <Card key={c.id} c={c} onOpen={p.onOpenCard} />
                    ))}
                  </ul>
                ) : (
                  <p className="m-0 px-1 text-[13px] text-muted">{col.empty}</p>
                )}
                {col.more && (
                  <button
                    type="button"
                    onClick={col.more.onClick}
                    className="cursor-pointer self-start border-0 bg-transparent px-1.5 py-1 text-sm font-medium text-olive underline"
                  >
                    {col.more.label}
                  </button>
                )}
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
