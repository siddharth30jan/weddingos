"use client";

import { useRef } from "react";
import { AlertCircleIcon, CheckIcon, Spinner } from "../auth/icons";
import { useFocusOnce } from "../shared/useFocusOnce";
import type { ScheduleEditorProps } from "./types";

const control =
  "h-[46px] w-full rounded-xl border px-3 text-base text-ink placeholder:text-muted/80 aria-disabled:cursor-not-allowed aria-disabled:bg-cream";
const ok = "border-line bg-white";
const bad = "border-[1.5px] border-danger bg-danger-tint";

/** The Schedule tab: an event's hour-by-hour plan, edited row by row and saved together. */
export function ScheduleEditor(p: ScheduleEditorProps) {
  // Inputs by id, plus "add" for the Add a row button (focused after Discard or removing the last row).
  const refs = useRef<Record<string, HTMLInputElement | HTMLButtonElement | null>>({});
  useFocusOnce(p.focusRequest?.key, () => p.focusRequest && refs.current[p.focusRequest.name]?.focus());

  return (
    <section className="min-w-0 rounded-[22px] border border-[#E6DCCB] bg-cream p-6" aria-labelledby="schedule-title">
      <h2 id="schedule-title" className="m-0 font-serif text-[28px] font-semibold leading-[1.1]">
        {p.title}
      </h2>
      <p className="m-0 mt-1.5 text-sm text-muted">{p.lead}</p>

      {p.problem && (
        <div role="alert" className="mt-4 flex gap-3 rounded-[14px] border border-alert-error-line bg-alert-error-bg p-4 text-sm text-alert-error-text">
          <AlertCircleIcon className="mt-px flex-none" />
          <span>{p.problem}</span>
        </div>
      )}

      {p.rows.length === 0 ? (
        <p className="m-0 mt-5 text-muted">{p.labels.empty}</p>
      ) : (
        <ol className="m-0 mt-5 flex list-none flex-col gap-3 p-0">
          {p.rows.map((row, i) => {
            const n = i + 1;
            const timeId = `sched-${row.key}-time`;
            const titleId = `sched-${row.key}-title`;
            return (
              <li key={row.key} className="flex flex-wrap items-start gap-3 border-t border-[#ECE3D3] pt-3 first:border-t-0 first:pt-0">
                <div className="flex w-[130px] flex-none flex-col gap-1">
                  <label htmlFor={timeId} className="sr-only">
                    {p.labels.time} {n}
                  </label>
                  <input
                    ref={(el) => {
                      refs.current[timeId] = el;
                    }}
                    id={timeId}
                    type="time"
                    value={row.time}
                    readOnly={!p.canEdit || p.busy}
                    aria-disabled={!p.canEdit || p.busy || undefined}
                    aria-invalid={row.timeError ? true : undefined}
                    aria-describedby={row.timeError ? `${timeId}-error` : undefined}
                    onChange={(e) => p.onChange(row.key, "time", e.target.value)}
                    className={`${control} ${row.timeError ? bad : ok}`}
                  />
                  {row.timeError && (
                    <p id={`${timeId}-error`} className="m-0 text-[13px] text-danger">
                      {row.timeError}
                    </p>
                  )}
                </div>
                <div className="flex min-w-[180px] flex-1 flex-col gap-1">
                  <label htmlFor={titleId} className="sr-only">
                    {p.labels.title} {n}
                  </label>
                  <input
                    ref={(el) => {
                      refs.current[titleId] = el;
                    }}
                    id={titleId}
                    type="text"
                    value={row.title}
                    maxLength={p.titleMax}
                    placeholder={p.labels.titlePlaceholder}
                    readOnly={!p.canEdit || p.busy}
                    aria-disabled={!p.canEdit || p.busy || undefined}
                    aria-invalid={row.titleError ? true : undefined}
                    aria-describedby={row.titleError ? `${titleId}-error` : undefined}
                    onChange={(e) => p.onChange(row.key, "title", e.target.value)}
                    className={`${control} ${row.titleError ? bad : ok}`}
                  />
                  {row.titleError && (
                    <p id={`${titleId}-error`} className="m-0 text-[13px] text-danger">
                      {row.titleError}
                    </p>
                  )}
                </div>
                {p.canEdit && (
                  <button
                    type="button"
                    aria-label={p.labels.remove(n)}
                    onClick={p.busy ? undefined : () => p.onRemove(row.key)}
                    aria-disabled={p.busy || undefined}
                    className="h-[46px] w-[46px] flex-none cursor-pointer rounded-full border border-line bg-transparent text-xl leading-none text-muted hover:border-danger hover:text-danger"
                  >
                    ×
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      )}

      {p.canEdit && (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            ref={(el) => {
              refs.current.add = el;
            }}
            type="button"
            onClick={p.busy || p.limitReached ? undefined : p.onAdd}
            aria-disabled={p.busy || p.limitReached || undefined}
            className="h-10 cursor-pointer rounded-full border border-line-strong bg-cream px-4 text-sm font-medium text-ink hover:border-olive aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
          >
            + {p.labels.add}
          </button>
          <button
            type="button"
            onClick={p.busy || !p.dirty ? undefined : p.onSave}
            aria-disabled={p.busy || !p.dirty || undefined}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border-0 bg-olive px-5 text-sm font-semibold text-white hover:bg-olive-deep aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
          >
            {p.busy && <Spinner />}
            {p.busy ? p.labels.saving : p.labels.save}
          </button>
          {p.dirty && !p.busy && (
            <button
              type="button"
              onClick={p.onDiscard}
              className="h-10 cursor-pointer rounded-full border-0 bg-transparent px-2 text-sm font-medium text-muted hover:text-ink"
            >
              {p.labels.discard}
            </button>
          )}
          <span role="status" className="text-sm text-olive-text">
            {p.saved && !p.dirty && (
              <span className="inline-flex items-center gap-1.5">
                <CheckIcon size={16} /> {p.labels.saved}
              </span>
            )}
          </span>
        </div>
      )}
    </section>
  );
}
