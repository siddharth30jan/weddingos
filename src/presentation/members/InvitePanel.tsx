"use client";

import { useEffect, useRef } from "react";
import { AlertCircleIcon, LockIcon, Spinner } from "../auth/icons";
import type { InvitePanelProps } from "./types";

const input =
  "h-[52px] w-full rounded-xl border px-4 text-base text-ink placeholder:text-muted/80 aria-disabled:cursor-not-allowed aria-disabled:bg-cream aria-disabled:text-muted";

/**
 * The "Invite someone to help plan" panel at the top of Members. Name and email only: the role
 * is fixed to member, so there is no picker. Holds only visual state (focus).
 */
export function InvitePanel(p: InvitePanelProps) {
  const refs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    if (p.focusRequest) refs.current[p.focusRequest.name]?.focus();
  }, [p.focusRequest]);

  return (
    <section
      aria-labelledby="invite-title"
      onKeyDown={(e) => {
        if (e.key === "Escape" && !p.busy) p.onClose();
      }}
      className="min-w-0 rounded-[22px] border-[1.5px] border-olive bg-paper p-6 shadow-[0_18px_40px_rgba(47,58,28,0.10)]"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="invite-title" className="m-0 font-serif text-[28px] font-semibold leading-[1.1]">
            {p.title}
          </h2>
          <p className="m-0 mt-1.5 text-[13px] text-muted">{p.subtitle}</p>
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

      <form
        noValidate
        className="mt-5 flex flex-col gap-[18px]"
        aria-busy={p.busy || undefined}
        onSubmit={(e) => {
          e.preventDefault();
          p.onSubmit();
        }}
      >
        <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
          {p.fields.map((f) => {
            const id = `invite-${f.name}`;
            const described = f.error ? `${id}-error` : f.hint ? `${id}-hint` : undefined;
            return (
              <div key={f.name} className="flex min-w-0 flex-col gap-2">
                <label htmlFor={id} className="text-sm font-medium text-ink">
                  {f.label}
                </label>
                <input
                  ref={(el) => {
                    refs.current[f.name] = el;
                  }}
                  id={id}
                  name={f.name}
                  type={f.type}
                  value={f.value}
                  placeholder={f.placeholder}
                  autoComplete={f.autoComplete}
                  spellCheck={f.type === "email" ? false : undefined}
                  autoCapitalize={f.type === "email" ? "none" : "words"}
                  readOnly={p.busy}
                  aria-disabled={p.busy || undefined}
                  aria-invalid={f.error ? true : undefined}
                  aria-describedby={described}
                  onChange={(e) => p.onChange(f.name, e.target.value)}
                  className={`${input} ${f.error ? "border-[1.5px] border-danger bg-danger-tint" : "border-line bg-white"}`}
                />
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
          })}
        </div>

        <div className="flex items-center gap-3 rounded-[14px] bg-sage-tint px-4 py-3.5 text-olive-deep">
          <LockIcon size={18} className="flex-none" />
          <span className="text-sm">
            <strong className="font-semibold">{p.roleNote.strong}</strong> {p.roleNote.body}
          </span>
        </div>

        {p.note && <p className="m-0 text-[13px] text-alert-warn-text">{p.note}</p>}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            aria-disabled={p.submit.busy || undefined}
            className="inline-flex h-[46px] cursor-pointer items-center gap-2 rounded-full border-0 bg-olive px-[22px] text-[15px] font-semibold text-white transition-colors hover:bg-olive-deep aria-disabled:cursor-not-allowed aria-disabled:opacity-85"
          >
            {p.submit.busy && <Spinner />}
            {p.submit.label}
          </button>
          <button
            type="button"
            onClick={p.busy ? undefined : p.onClose}
            aria-disabled={p.busy || undefined}
            className="h-10 cursor-pointer rounded-full border border-line-strong bg-cream px-4 text-sm font-medium text-ink hover:border-olive aria-disabled:cursor-not-allowed aria-disabled:opacity-70"
          >
            {p.cancelLabel}
          </button>
        </div>
      </form>
    </section>
  );
}
