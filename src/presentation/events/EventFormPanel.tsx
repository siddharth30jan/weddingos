"use client";

import { useId, useRef } from "react";
import { AlertCircleIcon, Spinner } from "../auth/icons";
import { useFocusOnce } from "../shared/useFocusOnce";
import type { EventFormField, EventFormProps } from "./types";

const control =
  "w-full rounded-xl border px-4 text-base text-ink placeholder:text-muted/80 aria-disabled:cursor-not-allowed aria-disabled:bg-cream aria-disabled:text-muted";
const pill = "inline-flex h-[46px] cursor-pointer items-center gap-2 rounded-full border-0 px-[22px] text-[15px] font-semibold";
const ghost =
  "h-10 cursor-pointer rounded-full border border-line-strong bg-cream px-4 text-sm font-medium text-ink hover:border-olive aria-disabled:cursor-not-allowed aria-disabled:opacity-70";

/**
 * New event / Edit event panel. Name, date, start and end, where, address and description.
 * Pure presentation; holds only focus.
 */
export function EventFormPanel(p: EventFormProps) {
  const formId = useId();
  const refs = useRef<Record<string, HTMLInputElement | HTMLTextAreaElement | null>>({});
  const confirmRef = useRef<HTMLButtonElement>(null);
  const deleteRef = useRef<HTMLButtonElement>(null);

  useFocusOnce(p.focusRequest?.key, () => p.focusRequest && refs.current[p.focusRequest.name]?.focus());
  useFocusOnce(p.remove?.confirming ? "confirm" : null, () => confirmRef.current?.focus());
  useFocusOnce(p.remove?.focusKey || null, () => deleteRef.current?.focus());

  const field = (f: EventFormField) => {
    const id = `${formId}-${f.name}`;
    const described = f.error ? `${id}-error` : f.hint ? `${id}-hint` : undefined;
    const common = {
      id,
      name: f.name,
      value: f.value,
      placeholder: f.placeholder,
      readOnly: p.busy,
      "aria-disabled": p.busy || undefined,
      "aria-invalid": f.error ? true : undefined,
      "aria-describedby": described,
      className: `${control} ${f.error ? "border-[1.5px] border-danger bg-danger-tint" : "border-line bg-white"}`,
    };
    return (
      <div
        key={f.name}
        className={`flex min-w-0 flex-col gap-2 ${f.kind === "date" || f.kind === "time" ? "" : "sm:col-span-full"}`}
      >
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor={id} className="text-sm font-medium text-ink">
            {f.label}
            {f.optionalLabel && <span className="ml-1.5 text-[13px] font-normal text-hint">{f.optionalLabel}</span>}
          </label>
          {f.kind === "textarea" && f.max && (
            <span className="text-[13px] text-hint" aria-hidden="true">
              {f.value.length}/{f.max}
            </span>
          )}
        </div>
        {f.kind === "textarea" ? (
          <textarea
            {...common}
            ref={(el) => {
              refs.current[f.name] = el;
            }}
            rows={3}
            maxLength={f.max}
            onChange={(e) => p.onChange(f.name, e.target.value)}
            className={`${common.className} min-h-[96px] resize-y py-3`}
          />
        ) : (
          <input
            {...common}
            ref={(el) => {
              refs.current[f.name] = el;
            }}
            type={f.kind}
            maxLength={f.max}
            autoComplete="off"
            autoCapitalize={f.kind === "text" ? "sentences" : undefined}
            onChange={(e) => p.onChange(f.name, e.target.value)}
            className={`${common.className} h-[52px]`}
          />
        )}
        {f.error ? (
          <p id={`${id}-error`} className="m-0 flex items-start gap-1.5 text-[13px] text-danger">
            <AlertCircleIcon size={16} className="mt-0.5 flex-none" />
            {f.error}
          </p>
        ) : (
          f.hint && (
            <p id={`${id}-hint`} className="m-0 text-[13px] text-hint">
              {f.hint}
            </p>
          )
        )}
      </div>
    );
  };

  return (
    <section
      aria-labelledby={`${formId}-title`}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !p.busy) p.onClose();
      }}
      className="min-w-0 rounded-[22px] border-[1.5px] border-olive bg-paper p-6 shadow-[0_18px_40px_rgba(47,58,28,0.10)]"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 id={`${formId}-title`} className="m-0 font-serif text-[28px] font-semibold leading-[1.1]">
            {p.title}
          </h2>
          {p.subtitle && <p className="m-0 mt-1.5 text-[13px] text-muted">{p.subtitle}</p>}
        </div>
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

      {p.suggestions && (
        <div className="mt-5">
          <p className="m-0 text-[13px] text-muted" id={`${formId}-suggest`}>
            {p.suggestions.label}
          </p>
          <div role="group" aria-labelledby={`${formId}-suggest`} className="mt-2 flex flex-wrap gap-2">
            {p.suggestions.items.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => p.suggestions?.onPick(name)}
                className="cursor-pointer rounded-full border border-line bg-cream px-3.5 py-1.5 text-sm text-ink hover:border-olive"
              >
                {name}
              </button>
            ))}
          </div>
        </div>
      )}

      <form
        noValidate
        className="mt-5 flex flex-col gap-[18px]"
        aria-busy={p.busy || undefined}
        onSubmit={(e) => {
          e.preventDefault();
          p.onSubmit();
        }}
      >
        <div className="grid gap-4 sm:grid-cols-3">{p.fields.map(field)}</div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            aria-disabled={p.submit.busy || undefined}
            className={`${pill} bg-olive text-white transition-colors hover:bg-olive-deep aria-disabled:cursor-not-allowed aria-disabled:opacity-85`}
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
    </section>
  );
}
