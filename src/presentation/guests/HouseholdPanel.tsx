"use client";

import { useId, useRef } from "react";
import { AlertCircleIcon, CheckIcon, Spinner } from "../auth/icons";
import { useFocusOnce } from "../shared/useFocusOnce";
import type { HouseholdPanelProps, TextField, Tone } from "./types";

const control = "w-full rounded-xl border px-4 text-base text-ink placeholder:text-muted/80";
const okBorder = "border-line bg-white";
const badBorder = "border-[1.5px] border-danger bg-danger-tint";
const ghost =
  "inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full border border-line-strong bg-cream px-4 text-sm font-medium text-ink hover:border-olive aria-disabled:cursor-not-allowed aria-disabled:opacity-70";
const primary =
  "inline-flex h-[46px] cursor-pointer items-center justify-center gap-2 rounded-full border-0 bg-olive px-[22px] text-[15px] font-semibold text-white hover:bg-olive-deep aria-disabled:cursor-not-allowed aria-disabled:opacity-80";
const danger = "inline-flex h-10 cursor-pointer items-center rounded-full border-0 bg-danger px-4 text-sm font-semibold text-white hover:bg-alert-error-text";

export const CHIP: Record<Tone, string> = {
  sage: "bg-sage-tint text-olive-deep",
  blush: "bg-blush-tint text-blush-label",
  sand: "bg-sand text-sand-label",
  terracotta: "bg-[#F2D3C2] text-alert-error-text",
};

function ErrorText({ id, text }: { id: string; text?: string }) {
  if (!text) return null;
  return (
    <p id={id} className="m-0 flex items-start gap-1.5 text-[13px] text-danger">
      <AlertCircleIcon size={16} className="mt-0.5 flex-none" />
      {text}
    </p>
  );
}

/** Add a household, or open one: its details, its people and their answers, and its private link. */
export function HouseholdPanel(p: HouseholdPanelProps) {
  const id = useId();
  const refs = useRef<Record<string, HTMLElement | null>>({});
  const confirmRotate = useRef<HTMLButtonElement>(null);
  const confirmRemove = useRef<HTMLButtonElement>(null);
  useFocusOnce(p.focusRequest?.key, () => p.focusRequest && refs.current[p.focusRequest.name]?.focus());
  useFocusOnce(p.link?.rotate.confirming ? "rotate" : null, () => confirmRotate.current?.focus());
  useFocusOnce(p.remove?.confirming ? "remove" : null, () => confirmRemove.current?.focus());
  const f = p.form;

  const input = (name: keyof typeof f.fields, field: TextField | undefined) => {
    if (!field) return null;
    const fid = `${id}-${name}`;
    const describedBy = [field.error ? `${fid}-error` : "", field.hint ? `${fid}-hint` : ""].filter(Boolean).join(" ") || undefined;
    return (
      <div className="flex min-w-0 flex-col gap-2">
        <label htmlFor={fid} className="text-sm font-medium text-ink">
          {field.label}
          {field.optional && <span className="ml-1.5 text-[13px] font-normal text-hint">{field.optional}</span>}
        </label>
        <input
          ref={(el) => {
            refs.current[name] = el;
          }}
          id={fid}
          type={field.type ?? "text"}
          value={field.value}
          maxLength={field.max}
          autoComplete={field.autoComplete ?? "off"}
          readOnly={p.busy}
          aria-invalid={field.error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(e) => f.onChange(name, e.target.value)}
          className={`${control} h-[52px] ${field.error ? badBorder : okBorder}`}
        />
        {field.hint && (
          <p id={`${fid}-hint`} className="m-0 text-[13px] text-hint">
            {field.hint}
          </p>
        )}
        <ErrorText id={`${fid}-error`} text={field.error} />
      </div>
    );
  };

  return (
    <section
      aria-labelledby={`${id}-heading`}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !p.busy && !(e.target instanceof HTMLSelectElement)) p.onClose();
      }}
      className="min-w-0 rounded-[22px] border-[1.5px] border-olive bg-paper p-6 shadow-[0_18px_40px_rgba(47,58,28,0.10)]"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 id={`${id}-heading`} className="m-0 break-words font-serif text-[28px] font-semibold leading-[1.1]">
            {p.title}
          </h2>
          {p.status && (
            <p className="m-0 mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${CHIP[p.status.tone]}`}>{p.status.label}</span>
              {p.status.detail}
            </p>
          )}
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

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <form
          noValidate
          aria-busy={p.busy || undefined}
          aria-labelledby={p.formTitle ? `${id}-form-title` : undefined}
          onSubmit={(e) => {
            e.preventDefault();
            f.onSubmit();
          }}
          className="flex min-w-0 flex-col gap-[18px]"
        >
          {p.formTitle && (
            <h3 id={`${id}-form-title`} className="m-0 text-base font-semibold">
              {p.formTitle}
            </h3>
          )}
          {input("displayName", f.fields.displayName)}
          {input("primaryGuestName", f.fields.primaryGuestName)}
          <div className="grid gap-[18px] sm:grid-cols-2">
            {input("email", f.fields.email)}
            {input("phone", f.fields.phone)}
          </div>
          <fieldset
            className="m-0 min-w-0 border-0 p-0"
            aria-describedby={f.events.error ? `${id}-events-error` : undefined}
            ref={(el) => {
              refs.current.invitedEventIds = el;
            }}
            tabIndex={-1}
          >
            <legend className="mb-2 text-sm font-medium text-ink">{f.events.legend}</legend>
            <div className="flex flex-wrap gap-2">
              {f.events.options.map((o) => (
                <label
                  key={o.id}
                  className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line bg-white px-3.5 text-sm has-[:checked]:border-olive has-[:checked]:bg-sage-tint"
                >
                  <input type="checkbox" checked={o.checked} aria-disabled={p.busy || undefined} onChange={() => !p.busy && f.onToggleEvent(o.id)} className="h-[18px] w-[18px] accent-olive" />
                  {o.label}
                </label>
              ))}
            </div>
            <div className="mt-2">
              <ErrorText id={`${id}-events-error`} text={f.events.error} />
            </div>
          </fieldset>
          {input("notes", f.fields.notes)}
          <div>
            <button type="submit" aria-disabled={p.busy || f.submit.disabled || undefined} className={primary}>
              {f.submit.busy ? (
                <>
                  <Spinner />
                  {f.submit.busyLabel}
                </>
              ) : (
                f.submit.label
              )}
            </button>
          </div>
        </form>

        {(p.people || p.link) && (
          <div className="flex min-w-0 flex-col gap-6">
            {p.people && (
              <section aria-labelledby={`${id}-people`} className="flex flex-col gap-3">
                <h3 id={`${id}-people`} className="m-0 text-base font-semibold">
                  {p.people.title}
                </h3>
                <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
                  {p.people.rows.map((person) => (
                    <li key={person.id} className="rounded-2xl border border-[#E6DCCB] bg-cream p-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="break-words font-semibold">{person.name}</div>
                          <div className="text-[13px] text-muted">{person.sub}</div>
                        </div>
                        {person.remove && (
                          <button
                            type="button"
                            onClick={p.busy ? undefined : person.remove.onClick}
                            aria-disabled={p.busy || undefined}
                            aria-label={person.remove.ariaLabel}
                            className="min-h-10 flex-none cursor-pointer border-0 bg-transparent px-1 text-sm font-semibold text-blush-label hover:underline"
                          >
                            {person.remove.label}
                          </button>
                        )}
                      </div>
                      {person.attendance.length > 0 && (
                        <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                          {person.attendance.map((a) => {
                            const sid = `${id}-${person.id}-${a.eventId}`;
                            return (
                              <div key={a.eventId} className="flex min-w-0 items-center justify-between gap-2 rounded-xl bg-white px-3 py-1.5">
                                <label htmlFor={sid} className="min-w-0 truncate text-sm">
                                  <span className="sr-only">{person.name}, </span>
                                  {a.event}
                                </label>
                                <select
                                  id={sid}
                                  value={a.value}
                                  aria-disabled={p.busy || undefined}
                                  onChange={(e) => a.onChange(e.target.value as "attending" | "not_attending")}
                                  className="h-9 flex-none rounded-lg border border-line bg-cream px-2 text-sm text-ink"
                                >
                                  {a.value === "pending" && (
                                    <option value="pending" disabled>
                                      {p.people!.attendanceLabels.pending}
                                    </option>
                                  )}
                                  <option value="attending">{p.people!.attendanceLabels.attending}</option>
                                  <option value="not_attending">{p.people!.attendanceLabels.not_attending}</option>
                                </select>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
                <form
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!p.busy && !p.people!.add.disabled) p.people!.add.onAdd();
                  }}
                  className="flex flex-wrap items-end gap-2"
                >
                  <div className="flex min-w-[200px] flex-1 flex-col gap-2">
                    <label htmlFor={`${id}-add`} className="text-sm font-medium">
                      {p.people.add.name.label}
                    </label>
                    <input
                      ref={(el) => {
                        refs.current.addGuest = el;
                      }}
                      id={`${id}-add`}
                      type="text"
                      value={p.people.add.name.value}
                      maxLength={p.people.add.name.max}
                      autoComplete="off"
                      aria-invalid={p.people.add.name.error ? true : undefined}
                      aria-describedby={p.people.add.name.error ? `${id}-add-error` : p.people.add.disabled ? `${id}-add-note` : undefined}
                      onChange={(e) => p.people!.add.onChange(e.target.value)}
                      className={`${control} h-11 ${p.people.add.name.error ? badBorder : okBorder}`}
                    />
                  </div>
                  <button type="submit" aria-disabled={p.busy || Boolean(p.people.add.disabled) || undefined} className={ghost}>
                    {p.people.add.label}
                  </button>
                  <div className="basis-full">
                    <ErrorText id={`${id}-add-error`} text={p.people.add.name.error} />
                    {p.people.add.disabled && (
                      <p id={`${id}-add-note`} className="m-0 text-[13px] text-hint">
                        {p.people.add.disabled}
                      </p>
                    )}
                  </div>
                </form>
                {p.people.rsvpNote && (
                  <div className="rounded-2xl bg-[#EDE5D6] p-3.5 text-sm">
                    <div className="font-semibold">{p.people.rsvpNote.label}</div>
                    <p className="m-0 mt-1 whitespace-pre-line break-words text-muted">{p.people.rsvpNote.text}</p>
                  </div>
                )}
              </section>
            )}

            {p.link && (
              <section aria-labelledby={`${id}-link`} className="flex flex-col gap-2.5 rounded-2xl border border-[#E6DCCB] bg-cream p-4">
                <h3 id={`${id}-link`} className="m-0 text-base font-semibold">
                  {p.link.title}
                </h3>
                <div className={`flex flex-wrap items-center gap-2 rounded-xl px-3 py-2 text-sm ${p.link.invitation.failed ? "bg-alert-error-bg text-alert-error-text" : "bg-white"}`}>
                  <span className="min-w-0 break-words">
                    <span className="font-semibold">{p.link.invitation.title}:</span> {p.link.invitation.text}
                  </span>
                  <button
                    type="button"
                    onClick={p.busy ? undefined : p.link.invitation.resend.onClick}
                    aria-disabled={p.busy || undefined}
                    className="ml-auto cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-olive hover:underline"
                  >
                    {p.link.invitation.resend.label}
                  </button>
                </div>
                <p className="m-0 text-sm text-muted">{p.link.body}</p>
                {p.link.url && (
                  <p className="m-0 break-all rounded-lg bg-white px-3 py-2 font-mono text-[13px] text-ink">{p.link.url}</p>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" onClick={p.link.copy.onClick} className={ghost}>
                    {p.link.copy.label}
                  </button>
                  {p.link.copy.done && (
                    <span role="status" className="inline-flex items-center gap-1.5 text-sm font-medium text-olive-deep">
                      <CheckIcon size={16} />
                      {p.link.copy.done}
                    </span>
                  )}
                  {!p.link.rotate.confirming && (
                    <button type="button" onClick={p.busy ? undefined : p.link.rotate.onClick} aria-disabled={p.busy || undefined} className={ghost}>
                      {p.link.rotate.label}
                    </button>
                  )}
                </div>
                {p.link.rotate.confirming && (
                  <div role="group" aria-label={p.link.rotate.label} className="flex flex-col gap-2 rounded-xl border border-alert-warn-line bg-alert-warn-bg p-3 text-sm text-alert-warn-text">
                    <p className="m-0">{p.link.rotate.confirmText}</p>
                    <div className="flex flex-wrap gap-2">
                      <button ref={confirmRotate} type="button" onClick={p.link.rotate.onConfirm} className={danger}>
                        {p.link.rotate.confirmLabel}
                      </button>
                      <button type="button" onClick={p.link.rotate.onCancel} className={ghost}>
                        {p.link.rotate.cancelLabel}
                      </button>
                    </div>
                  </div>
                )}
                {p.link.closedNote && <p className="m-0 text-sm text-muted">{p.link.closedNote}</p>}
                {p.link.reopen && (
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="text-muted">{p.link.reopen.text}</span>
                    <button type="button" onClick={p.busy ? undefined : p.link.reopen.onClick} aria-disabled={p.busy || undefined} className={ghost}>
                      {p.link.reopen.label}
                    </button>
                  </div>
                )}
              </section>
            )}

            {p.remove && (
              <div className="flex flex-col gap-2">
                {!p.remove.confirming ? (
                  <div>
                    <button
                      type="button"
                      onClick={p.busy ? undefined : p.remove.onClick}
                      aria-disabled={p.busy || undefined}
                      className="cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-danger hover:underline"
                    >
                      {p.remove.label}
                    </button>
                  </div>
                ) : (
                  <div role="group" aria-label={p.remove.label} className="flex flex-col gap-2 rounded-xl border border-alert-error-line bg-alert-error-bg p-3 text-sm text-alert-error-text">
                    <p className="m-0">{p.remove.confirmText}</p>
                    <div className="flex flex-wrap gap-2">
                      <button ref={confirmRemove} type="button" onClick={p.remove.onConfirm} className={danger}>
                        {p.remove.confirmLabel}
                      </button>
                      <button type="button" onClick={p.remove.onCancel} className={ghost}>
                        {p.remove.cancelLabel}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
