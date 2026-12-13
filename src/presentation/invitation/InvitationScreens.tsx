"use client";

import { useEffect, useId, useRef } from "react";
import { AlertCircleIcon, CheckIcon, Spinner } from "../auth/icons";
import { useFocusOnce } from "../shared/useFocusOnce";
import type { AddPersonSheetProps, DoneScreenProps, GoneScreenProps, InvitationScreenProps, InviteHeader, RsvpScreenProps } from "./types";

/** Guest pages are phones first (PRD 15): one column, at most 480px wide on bigger screens. */
const page = "mx-auto min-h-dvh w-full max-w-[480px] bg-page text-ink";
const primaryBtn =
  "flex h-[54px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border-0 bg-olive text-base font-semibold text-white no-underline hover:bg-olive-deep aria-disabled:cursor-not-allowed aria-disabled:opacity-80";
const secondaryBtn =
  "flex h-[54px] w-full cursor-pointer items-center justify-center rounded-full border border-line-strong bg-cream text-base font-medium text-ink hover:border-olive";
const card = "rounded-[20px] border border-[#E2D8C6] bg-cream p-[18px]";
const eyebrow = "m-0 text-xs font-semibold tracking-[0.16em] text-hint";

function Header({ monogram, household }: InviteHeader) {
  return (
    <header className="flex items-center justify-between gap-3 border-b border-[#E2D8C6] px-5 py-4">
      <span className="font-serif text-[22px] font-semibold" aria-hidden="true">
        {monogram}
      </span>
      <span className="min-w-0 truncate text-[13px] text-muted">{household}</span>
    </header>
  );
}

const DOTS = ["bg-blush-tint", "bg-sage-tint", "bg-sand"];

export function InvitationScreen(p: InvitationScreenProps) {
  return (
    <div className={page}>
      <Header {...p.header} />
      <main>
        <section
          data-surface="dark"
          aria-label={p.card.datesLine}
          className="relative m-5 overflow-hidden rounded-[28px] bg-olive px-6 pb-8 pt-10 text-center text-cream"
        >
          <div aria-hidden="true" className="absolute left-1/2 top-[18px] h-[300px] w-[220px] -translate-x-1/2 rounded-t-[110px] border-[1.5px] border-b-0 border-sage" />
          <div aria-hidden="true" className="absolute -bottom-[70px] -right-[50px] h-[120px] w-[120px] rounded-full bg-blush opacity-50" />
          <p className="relative m-0 mt-8 text-xs tracking-[0.2em] text-sage-soft">{p.card.eyebrow}</p>
          <h1 className="relative m-0 mt-3.5 break-words font-serif text-[50px] font-medium leading-none">
            {p.card.bride}
            <br />
            <em>&amp;</em> {p.card.groom}
          </h1>
          <p className="relative m-0 mt-[18px] text-[15px] text-on-olive">{p.card.invite}</p>
          <p className="relative m-0 mt-[22px] text-[13px] tracking-[0.18em] text-sage-soft">{p.card.datesLine}</p>
        </section>

        <div className="px-5 pb-8">
          <p className={eyebrow}>{p.greeting.eyebrow}</p>
          <h2 className="m-0 mt-1 break-words font-serif text-[32px] font-medium leading-[1.1]">{p.greeting.name}</h2>
          <p className="m-0 mt-2.5 text-muted">{p.greeting.body}</p>
          <ul className="m-0 mt-[18px] list-none border-b border-[#E2D8C6] p-0">
            {p.events.map((e, i) => (
              <li key={e.id} className="flex gap-3.5 border-t border-[#E2D8C6] py-3.5">
                <span aria-hidden="true" className={`w-2.5 flex-none rounded-md ${DOTS[i % DOTS.length]}`} />
                <div className="min-w-0">
                  <div className="font-semibold">{e.name}</div>
                  <div className="text-sm text-muted">{e.when}</div>
                  {e.venue && <div className="break-words text-sm text-muted">{e.venue}</div>}
                </div>
              </li>
            ))}
          </ul>
          {p.action && (
            <button type="button" onClick={p.action.onClick} className={`${primaryBtn} mt-6`}>
              {p.action.label}
            </button>
          )}
          <p className="m-0 mt-3.5 text-center text-sm text-muted">{p.footnote}</p>
          <div className={`${card} mt-6 flex items-center gap-3.5`}>
            <span aria-hidden="true" className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-[#EDE5D6]">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4A473C" strokeWidth="1.8">
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <circle cx="9" cy="10" r="2" />
                <path d="M21 16l-5-5-9 8" />
              </svg>
            </span>
            <div>
              <div className="font-semibold">{p.photos.title}</div>
              <div className="text-sm text-muted">{p.photos.body}</div>
            </div>
          </div>
          <p className="m-0 mt-6 text-center text-[13px] text-muted">{p.privacy}</p>
        </div>
      </main>
    </div>
  );
}

const option =
  "flex min-h-12 cursor-pointer items-center gap-3 rounded-[14px] border px-3.5 text-[15px] has-[:checked]:border-olive has-[:checked]:bg-[#EEF1E3] has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-70";

export function RsvpScreen(p: RsvpScreenProps) {
  const id = useId();
  const alertRef = useRef<HTMLDivElement>(null);
  useFocusOnce(p.focus?.key, () => {
    if (!p.focus) return;
    if (p.focus.target === "alert") alertRef.current?.focus();
    else document.getElementById(`${id}-${p.focus.target}`)?.focus();
  });

  return (
    <div className={page}>
      <Header {...p.header} />
      <main className="px-5 pb-[150px] pt-5">
        <button type="button" onClick={p.back.onClick} className="cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-olive hover:underline">
          ← {p.back.label}
        </button>
        <h1 className="m-0 mt-3 font-serif text-[36px] font-medium leading-[1.05]">{p.title}</h1>
        <p className="m-0 mt-2 text-muted">{p.intro}</p>

        {p.problem && (
          <div
            ref={alertRef}
            tabIndex={-1}
            role="alert"
            className="mt-5 flex gap-3 rounded-[14px] border border-alert-error-line bg-alert-error-bg p-4 text-sm text-alert-error-text"
          >
            <AlertCircleIcon className="mt-px flex-none" />
            <span>{p.problem}</span>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-3.5">
          {p.people.map((person) => (
            <fieldset
              key={person.key}
              id={`${id}-${person.key}`}
              tabIndex={-1}
              aria-describedby={person.error ? `${id}-${person.key}-error` : undefined}
              className={`${card} m-0 flex min-w-0 flex-col gap-2 ${person.error ? "border-[1.5px] border-danger" : ""}`}
            >
              <legend className="sr-only">{person.name}</legend>
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="break-words text-[17px] font-semibold" aria-hidden="true">
                    {person.name}
                  </div>
                  <div className="text-[13px] text-muted">{person.sub}</div>
                </div>
                {person.remove && (
                  <button
                    type="button"
                    onClick={person.remove.onClick}
                    aria-label={person.remove.ariaLabel}
                    className="min-h-11 flex-none cursor-pointer border-0 bg-transparent px-1 text-sm font-semibold text-blush-label hover:underline"
                  >
                    {person.remove.label}
                  </button>
                )}
              </div>
              {person.options.map((o) => (
                <label key={o.id} className={`${option} border-line bg-paper`}>
                  <input
                    type="checkbox"
                    checked={o.checked}
                    disabled={person.cantCome.checked}
                    onChange={() => person.onToggle(o.id)}
                    className="h-5 w-5 flex-none accent-olive"
                  />
                  {o.label}
                </label>
              ))}
              <label className={`${option} mt-1 border-dashed border-line bg-paper`}>
                <input type="checkbox" checked={person.cantCome.checked} onChange={person.onCantCome} className="h-5 w-5 flex-none accent-olive" />
                {person.cantCome.label}
              </label>
              {person.error && (
                <p id={`${id}-${person.key}-error`} className="m-0 flex items-start gap-1.5 text-[13px] text-danger">
                  <AlertCircleIcon size={16} className="mt-0.5 flex-none" />
                  {person.error}
                </p>
              )}
            </fieldset>
          ))}
        </div>

        <button
          type="button"
          onClick={p.add.disabled ? undefined : p.add.onClick}
          aria-disabled={p.add.disabled ? true : undefined}
          aria-describedby={p.add.disabled ? `${id}-add-note` : undefined}
          className={`${secondaryBtn} mt-3.5 border-dashed aria-disabled:cursor-not-allowed aria-disabled:opacity-70`}
        >
          + {p.add.label}
        </button>
        {p.add.disabled && (
          <p id={`${id}-add-note`} className="m-0 mt-2 text-[13px] text-muted">
            {p.add.disabled}
          </p>
        )}

        <div className={`${card} mt-5 bg-[#EDE5D6]`}>
          <p className={eyebrow}>{p.tally.title}</p>
          <dl className="m-0 mt-2 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1.5 text-[15px]">
            {p.tally.rows.map((r) => (
              <div key={r.label} className="contents">
                <dt>{r.label}</dt>
                <dd className="m-0 font-semibold">{r.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="mt-[18px]">
          <label htmlFor={`${id}-note`} className="mb-1.5 block text-sm font-semibold">
            {p.note.label} <span className="font-normal text-muted">{p.note.optional}</span>
          </label>
          <textarea
            id={`${id}-note`}
            rows={3}
            value={p.note.value}
            maxLength={p.note.max}
            onChange={(e) => p.note.onChange(e.target.value)}
            className="w-full resize-y rounded-[14px] border border-line-strong bg-paper px-3.5 py-3 text-base text-ink"
          />
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-10">
        <div className="mx-auto max-w-[480px] border-t border-[#E2D8C6] bg-cream px-5 pb-[22px] pt-3.5 shadow-[0_-6px_20px_rgba(43,42,36,0.06)]">
          <button type="button" onClick={p.submit.busy ? undefined : p.submit.onClick} aria-disabled={p.submit.busy || undefined} className={primaryBtn}>
            {p.submit.busy ? (
              <>
                <Spinner />
                {p.submit.busyLabel}
              </>
            ) : (
              p.submit.label
            )}
          </button>
          {p.submit.footnote && <p className="m-0 mt-2 break-words text-center text-[13px] text-muted">{p.submit.footnote}</p>}
        </div>
      </div>
    </div>
  );
}

/** Bottom sheet to add a family member or friend. A real dialog: focus moves in, Escape closes. */
export function AddPersonSheet(p: AddPersonSheetProps) {
  const id = useId();
  const nameRef = useRef<HTMLInputElement>(null);
  const opener = useRef<Element | null>(null);
  useEffect(() => {
    opener.current = document.activeElement;
    nameRef.current?.focus();
    const back = opener.current;
    return () => {
      if (back instanceof HTMLElement) back.focus();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center">
      <div aria-hidden="true" className="absolute inset-0 bg-ink/45" onClick={p.onClose} />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        onKeyDown={(e) => {
          if (e.key === "Escape") return p.onClose();
          if (e.key !== "Tab") return;
          // Keep keyboard focus inside the sheet while it is open.
          const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("button, input, select, textarea")).filter((el) => !el.hasAttribute("disabled"));
          const first = items[0];
          const last = items[items.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last?.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first?.focus();
          }
        }}
        className="relative max-h-[92dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[26px] bg-page px-5 pb-[26px] pt-3"
      >
        <div aria-hidden="true" className="mx-auto mb-3.5 h-[5px] w-11 rounded-full bg-line-strong" />
        <div className="flex items-center justify-between gap-3">
          <h2 id={`${id}-title`} className="m-0 font-serif text-[30px] font-medium">
            {p.title}
          </h2>
          <button
            type="button"
            aria-label={p.closeLabel}
            onClick={p.onClose}
            className="h-11 w-11 flex-none cursor-pointer rounded-full border border-line bg-paper text-xl text-muted"
          >
            ×
          </button>
        </div>
        <p className="m-0 mt-1.5 text-muted">{p.intro}</p>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            p.onSubmit();
          }}
          className="mt-[18px] flex flex-col gap-[18px]"
        >
          <div>
            <label htmlFor={`${id}-name`} className="mb-1.5 block text-sm font-semibold">
              {p.name.label}
            </label>
            <input
              ref={nameRef}
              id={`${id}-name`}
              type="text"
              autoComplete="name"
              value={p.name.value}
              maxLength={p.name.max}
              aria-invalid={p.name.error ? true : undefined}
              aria-describedby={p.name.error ? `${id}-name-error` : undefined}
              onChange={(e) => p.name.onChange(e.target.value)}
              className={`h-[50px] w-full rounded-[14px] border px-3.5 text-base text-ink ${p.name.error ? "border-[1.5px] border-danger bg-danger-tint" : "border-line-strong bg-paper"}`}
            />
            {p.name.error && (
              <p id={`${id}-name-error`} className="m-0 mt-1.5 flex items-start gap-1.5 text-[13px] text-danger">
                <AlertCircleIcon size={16} className="mt-0.5 flex-none" />
                {p.name.error}
              </p>
            )}
          </div>
          <fieldset className="m-0 flex flex-col gap-2 border-0 p-0" aria-describedby={p.events.error ? `${id}-events-error` : `${id}-events-note`}>
            <legend className="mb-1.5 text-sm font-semibold">{p.events.legend}</legend>
            {p.events.options.map((o) => (
              <label key={o.id} className={`${option} border-line bg-paper`}>
                <input type="checkbox" checked={o.checked} onChange={() => p.events.onToggle(o.id)} className="h-5 w-5 flex-none accent-olive" />
                {o.label}
              </label>
            ))}
            {p.events.error ? (
              <p id={`${id}-events-error`} className="m-0 flex items-start gap-1.5 text-[13px] text-danger">
                <AlertCircleIcon size={16} className="mt-0.5 flex-none" />
                {p.events.error}
              </p>
            ) : (
              <p id={`${id}-events-note`} className="m-0 text-[13px] text-muted">
                {p.events.note}
              </p>
            )}
          </fieldset>
          <div>
            <label htmlFor={`${id}-notes`} className="mb-1.5 block text-sm font-semibold">
              {p.notes.label} <span className="font-normal text-muted">{p.notes.optional}</span>
            </label>
            <input
              id={`${id}-notes`}
              type="text"
              value={p.notes.value}
              maxLength={p.notes.max}
              onChange={(e) => p.notes.onChange(e.target.value)}
              className="h-[50px] w-full rounded-[14px] border border-line-strong bg-paper px-3.5 text-base text-ink"
            />
          </div>
          <button type="submit" className={primaryBtn}>
            {p.submitLabel}
          </button>
        </form>
      </section>
    </div>
  );
}

export function DoneScreen(p: DoneScreenProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), []);
  return (
    <div className={page}>
      <Header {...p.header} />
      <main className="px-5 pb-8 pt-7">
        {p.closedBadge ? (
          <p className="m-0 inline-block rounded-full bg-sand px-2.5 py-1 text-xs font-semibold text-sand-label">{p.closedBadge}</p>
        ) : (
          <span aria-hidden="true" className="flex h-16 w-16 items-center justify-center rounded-full bg-sage-tint text-olive">
            <CheckIcon size={30} />
          </span>
        )}
        <h1 ref={headingRef} tabIndex={-1} className="m-0 mt-[18px] break-words font-serif text-[40px] font-medium leading-[1.05] outline-none">
          {p.title}
        </h1>
        <p className="m-0 mt-2 text-muted">{p.body}</p>
        {p.emailNote && (
          <p role="status" className="m-0 mt-2 text-sm text-muted">
            {p.emailNote}
          </p>
        )}
        <div className={`${card} mt-[22px]`}>
          <p className={eyebrow}>{p.summary.title}</p>
          <ul className="m-0 mt-2.5 list-none p-0">
            {p.summary.rows.map((r) => (
              <li key={r.name} className="flex justify-between gap-3 border-t border-[#E2D8C6] py-3">
                <div className="min-w-0">
                  <div className="font-semibold">{r.name}</div>
                  <div className="break-words text-sm text-muted">{r.who}</div>
                </div>
                <span className="self-center whitespace-nowrap rounded-full bg-sage-tint px-2.5 py-1 text-xs font-semibold text-olive-deep">{r.badge}</span>
              </li>
            ))}
          </ul>
          {p.summary.declinedNote && <p className="m-0 border-t border-[#E2D8C6] pt-3 text-sm text-muted">{p.summary.declinedNote}</p>}
          {p.summary.note && <p className="m-0 mt-3 border-t border-[#E2D8C6] pt-3 text-sm italic text-muted">{p.summary.note}</p>}
        </div>
        {p.help && (
          <div className={`${card} mt-4 border-blush bg-blush-tint`}>
            <div className="font-semibold">{p.help.title}</div>
            <p className="m-0 mt-1 text-sm text-blush-text">{p.help.body}</p>
          </div>
        )}
        <div className="mt-[22px] flex flex-col gap-3">
          {p.actions.map((a) => (
            <button key={a.label} type="button" onClick={a.onClick} className={a.primary ? primaryBtn : secondaryBtn}>
              {a.label}
            </button>
          ))}
        </div>
        {p.footnote && <p className="m-0 mt-3.5 text-center text-sm text-muted">{p.footnote}</p>}
        {p.photos && (
          <div className={`${card} mt-[22px] border-[#DDE3C9] bg-[#EEF1E3]`}>
            <div className="font-semibold">{p.photos.title}</div>
            <p className="m-0 mt-1 text-sm text-muted">{p.photos.body}</p>
          </div>
        )}
      </main>
    </div>
  );
}

export function GoneScreen(p: GoneScreenProps) {
  return (
    <main className={`${page} flex flex-col justify-center px-6 py-8 text-center`}>
      <p className="m-0 font-serif text-[26px] font-semibold">{p.brand}</p>
      <span aria-hidden="true" className="mx-auto mt-[30px] flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#EDE5D6]">
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#4A473C" strokeWidth="1.8">
          <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1M4 4l16 16" />
        </svg>
      </span>
      <h1 className="m-0 mt-[22px] font-serif text-[36px] font-medium leading-[1.1]">{p.title}</h1>
      <p className="mx-auto mt-3 max-w-[300px] text-muted">{p.body}</p>
      <p className="m-0 mt-7 text-[13px] text-muted">{p.privacy}</p>
    </main>
  );
}
