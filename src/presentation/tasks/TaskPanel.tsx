"use client";

import { useId, useRef } from "react";
import { AlertCircleIcon, Spinner } from "../auth/icons";
import { useFocusOnce } from "../shared/useFocusOnce";
import type { TaskField, TaskPanelProps } from "./types";

const control =
  "w-full rounded-xl border px-4 text-base text-ink placeholder:text-muted/80 aria-disabled:cursor-not-allowed aria-disabled:bg-cream aria-disabled:text-muted";
const ok = "border-line bg-white";
const bad = "border-[1.5px] border-danger bg-danger-tint";
const ghost =
  "h-10 cursor-pointer rounded-full border border-line-strong bg-cream px-4 text-sm font-medium text-ink hover:border-olive aria-disabled:cursor-not-allowed aria-disabled:opacity-70";

/** New task / edit task panel above the board. Pure presentation; holds only focus. */
export function TaskPanel(p: TaskPanelProps) {
  const id = useId();
  const refs = useRef<Partial<Record<TaskField, HTMLElement | null>>>({});
  const confirmRef = useRef<HTMLButtonElement>(null);
  const deleteRef = useRef<HTMLButtonElement>(null);
  const f = p.fields;

  useFocusOnce(p.focusRequest?.key, () => p.focusRequest && refs.current[p.focusRequest.name as TaskField]?.focus());
  useFocusOnce(p.remove?.confirming ? "confirm" : null, () => confirmRef.current?.focus());
  useFocusOnce(p.remove?.focusKey || null, () => deleteRef.current?.focus());

  const fid = (name: TaskField) => `${id}-${name}`;
  const ref = (name: TaskField) => (el: HTMLElement | null) => {
    refs.current[name] = el;
  };
  const err = (name: TaskField, error?: string) =>
    error ? (
      <p id={`${fid(name)}-error`} className="m-0 flex items-start gap-1.5 text-[13px] text-danger">
        <AlertCircleIcon size={16} className="mt-0.5 flex-none" />
        {error}
      </p>
    ) : null;
  const label = (name: TaskField, text: string, optional?: string) => (
    <label htmlFor={fid(name)} className="text-sm font-medium text-ink">
      {text}
      {optional && <span className="ml-1.5 text-[13px] font-normal text-hint">{optional}</span>}
    </label>
  );
  const common = (name: TaskField, error?: string) => ({
    id: fid(name),
    name,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${fid(name)}-error` : undefined,
  });

  const select = (name: "eventId" | "assigneeId" | "priority", field: TaskPanelProps["fields"]["eventId"] & { readOnlyNote?: string }) => (
    <div className="flex min-w-0 flex-col gap-2">
      {label(name, field.label)}
      <select
        {...common(name, field.error)}
        ref={ref(name)}
        value={field.value}
        disabled={p.busy || Boolean(field.readOnlyNote)}
        aria-describedby={field.readOnlyNote ? `${fid(name)}-note` : field.error ? `${fid(name)}-error` : undefined}
        onChange={(e) => p.onChange(name, e.target.value)}
        className={`${control} h-[52px] ${field.error ? bad : ok} disabled:cursor-not-allowed disabled:bg-cream disabled:text-muted`}
      >
        {field.options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {field.readOnlyNote && (
        <p id={`${fid(name)}-note`} className="m-0 text-[13px] text-hint">
          {field.readOnlyNote}
        </p>
      )}
      {err(name, field.error)}
    </div>
  );

  return (
    <section
      aria-labelledby={`${id}-heading`}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !p.busy) p.onClose();
      }}
      className="min-w-0 rounded-[22px] border-[1.5px] border-olive bg-paper p-6 shadow-[0_18px_40px_rgba(47,58,28,0.10)]"
    >
      <div className="flex items-start justify-between gap-4">
        <h2 id={`${id}-heading`} className="m-0 min-w-0 break-words font-serif text-[28px] font-semibold leading-[1.1]">
          {p.title}
        </h2>
        <button
          type="button"
          aria-label={p.closeLabel}
          onClick={p.busy ? undefined : p.onClose}
          aria-disabled={p.busy || undefined}
          className="h-10 w-10 flex-none cursor-pointer rounded-full border-0 bg-page text-xl leading-none text-ink hover:bg-sand"
        >
          ×
        </button>
      </div>

      {p.problem && (
        <div role="alert" className="mt-5 flex gap-3 rounded-[14px] border border-alert-error-line bg-alert-error-bg p-4 text-sm text-alert-error-text">
          <AlertCircleIcon className="mt-px flex-none" />
          <span>{p.problem}</span>
        </div>
      )}

      <form
        noValidate
        aria-busy={p.busy || undefined}
        onSubmit={(e) => {
          e.preventDefault();
          p.onSubmit();
        }}
        className="mt-5 flex flex-col gap-[18px]"
      >
        <div className="flex flex-col gap-2">
          {label("title", f.title.label)}
          <input
            {...common("title", f.title.error)}
            ref={ref("title")}
            type="text"
            value={f.title.value}
            placeholder={f.title.placeholder}
            maxLength={f.title.max}
            autoComplete="off"
            readOnly={p.busy}
            aria-disabled={p.busy || undefined}
            onChange={(e) => p.onChange("title", e.target.value)}
            className={`${control} h-[52px] ${f.title.error ? bad : ok}`}
          />
          {err("title", f.title.error)}
        </div>

        <fieldset className="m-0 border-0 p-0">
          <legend className="mb-2 text-sm font-medium text-ink">{f.status.label}</legend>
          <div className="flex flex-wrap gap-2">
            {f.status.options.map((o) => (
              <label key={o.value} className="cursor-pointer">
                <input
                  type="radio"
                  name={`${id}-status`}
                  value={o.value}
                  checked={f.status.value === o.value}
                  disabled={p.busy}
                  onChange={() => p.onChange("status", o.value)}
                  className="peer sr-only"
                />
                <span className="inline-block rounded-full border border-line bg-cream px-3.5 py-2 text-sm text-ink peer-checked:border-olive peer-checked:bg-olive peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-olive">
                  {o.label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          {select("eventId", f.eventId)}
          {select("assigneeId", f.assigneeId)}
          {select("priority", f.priority)}
          <div className="flex min-w-0 flex-col gap-2">
            {label("deadline", f.deadline.label, f.deadline.optional)}
            <input
              {...common("deadline", f.deadline.error)}
              ref={ref("deadline")}
              type="date"
              value={f.deadline.value}
              readOnly={p.busy}
              aria-disabled={p.busy || undefined}
              aria-describedby={f.deadline.error ? `${fid("deadline")}-error` : `${fid("deadline")}-hint`}
              onChange={(e) => p.onChange("deadline", e.target.value)}
              className={`${control} h-[52px] ${f.deadline.error ? bad : ok}`}
            />
            {f.deadline.error ? (
              err("deadline", f.deadline.error)
            ) : (
              <p id={`${fid("deadline")}-hint`} className="m-0 text-[13px] text-hint">
                {f.deadline.hint}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-3">
            {label("description", f.description.label, f.description.optional)}
            <span className="text-[13px] text-hint" aria-hidden="true">
              {f.description.value.length}/{f.description.max}
            </span>
          </div>
          <textarea
            {...common("description", f.description.error)}
            ref={ref("description")}
            rows={3}
            value={f.description.value}
            placeholder={f.description.placeholder}
            maxLength={f.description.max}
            readOnly={p.busy}
            aria-disabled={p.busy || undefined}
            onChange={(e) => p.onChange("description", e.target.value)}
            className={`${control} min-h-[96px] resize-y py-3 ${f.description.error ? bad : ok}`}
          />
          {err("description", f.description.error)}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            aria-disabled={p.submit.busy || undefined}
            className="inline-flex h-[46px] cursor-pointer items-center gap-2 rounded-full border-0 bg-olive px-[22px] text-[15px] font-semibold text-white transition-colors hover:bg-olive-deep aria-disabled:cursor-not-allowed aria-disabled:opacity-85"
          >
            {p.submit.busy && <Spinner />}
            {p.submit.label}
          </button>
          <button type="button" onClick={p.busy ? undefined : p.onClose} aria-disabled={p.busy || undefined} className={ghost}>
            {p.cancelLabel}
          </button>
          {p.remove && (
            <div className="ml-auto flex flex-wrap items-center gap-2" role="group" aria-label={p.remove.label}>
              {p.remove.confirming ? (
                <>
                  <span className="text-sm text-danger">{p.remove.question}</span>
                  <button
                    ref={confirmRef}
                    type="button"
                    onClick={p.remove.busy ? undefined : p.remove.onConfirm}
                    aria-disabled={p.remove.busy || undefined}
                    className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border-0 bg-danger px-4 text-sm font-semibold text-white aria-disabled:opacity-85"
                  >
                    {p.remove.busy && <Spinner />}
                    {p.remove.confirmLabel}
                  </button>
                  <button type="button" onClick={p.remove.busy ? undefined : p.remove.onKeep} aria-disabled={p.remove.busy || undefined} className={ghost}>
                    {p.remove.keepLabel}
                  </button>
                </>
              ) : (
                <button
                  ref={deleteRef}
                  type="button"
                  onClick={p.busy ? undefined : p.remove.onAsk}
                  aria-disabled={p.busy || undefined}
                  className="h-10 cursor-pointer rounded-full border border-alert-error-line bg-transparent px-4 text-sm font-medium text-danger hover:bg-alert-error-bg"
                >
                  {p.remove.label}
                </button>
              )}
            </div>
          )}
        </div>
      </form>

      {p.history && (
        <section className="mt-6 border-t border-[#ECE3D3] pt-4" aria-labelledby={`${id}-history`}>
          <h3 id={`${id}-history`} className="m-0 text-sm font-semibold text-ink">
            {p.history.title}
          </h3>
          <ol className="m-0 mt-2 list-none p-0 text-sm">
            {p.history.items.map((h) => (
              <li key={h.id} className="flex flex-wrap justify-between gap-x-4 py-1">
                <span className="text-ink-soft">{h.text}</span>
                <span className="text-hint">{h.when}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </section>
  );
}
