"use client";

import Link from "next/link";
import { useId, useRef } from "react";
import { AlertCircleIcon, Spinner } from "../auth/icons";
import { NoticeBanner } from "../events/NoticeBanner";
import { useFocusOnce } from "../shared/useFocusOnce";
import { CHIP, HouseholdPanel } from "./HouseholdPanel";
import type { GuestsViewProps, Tone } from "./types";

const STAT_BG: Record<Tone, string> = { sage: "bg-sage-tint", blush: "bg-blush-tint", sand: "bg-sand", terracotta: "bg-[#F2D3C2]" };
const ghost =
  "inline-flex h-[46px] cursor-pointer items-center justify-center rounded-full border border-line-strong bg-cream px-[18px] text-[15px] font-medium text-ink no-underline hover:border-olive hover:text-ink";

/** Guests & invitations (design: "Guests and invitations"). Pure presentation. */
export function GuestsView(p: GuestsViewProps) {
  const id = useId();
  const createButton = useRef<HTMLButtonElement>(null);
  useFocusOnce(p.createFocusKey, () => createButton.current?.focus());
  useFocusOnce(p.rowFocus?.key, () => p.rowFocus && document.querySelector<HTMLButtonElement>(`[data-household="${CSS.escape(p.rowFocus.id)}"]`)?.focus());
  const d = p.deadline;

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="m-0 font-serif text-[clamp(2.25rem,5vw,2.75rem)] font-medium leading-[1.1]">{p.title}</h1>
          <p className="m-0 mt-1 text-muted">{p.subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {p.exportLink && (
            <a href={p.exportLink.href} download className={ghost}>
              {p.exportLink.label}
            </a>
          )}
          {!p.panel && !p.noEvents && (
            <button
              ref={createButton}
              type="button"
              onClick={p.create.onOpen}
              className="inline-flex h-[46px] cursor-pointer items-center gap-2 rounded-full border-0 bg-olive px-[22px] text-[15px] font-semibold text-white hover:bg-olive-deep"
            >
              + {p.create.label}
            </button>
          )}
        </div>
      </header>

      {p.notice && <NoticeBanner {...p.notice} />}

      {p.noEvents && (
        <div className="rounded-2xl border border-alert-warn-line bg-alert-warn-bg px-[18px] py-3.5 text-alert-warn-text">
          {p.noEvents.text}{" "}
          <Link href={p.noEvents.link.href} className="font-semibold">
            {p.noEvents.link.label}
          </Link>
        </div>
      )}

      {p.panel && <HouseholdPanel {...p.panel} />}

      <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3">
        {p.stats.map((s) => (
          <div key={s.label} className={`rounded-[18px] p-4 ${STAT_BG[s.tone]}`}>
            <div className="text-[13px] text-muted">{s.label}</div>
            <div className="font-serif text-4xl leading-[1.1]">{s.value}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
        <section aria-labelledby={`${id}-per-event`} className="rounded-[22px] border border-[#E6DCCB] bg-cream p-[18px]">
          <h2 id={`${id}-per-event`} className="m-0 text-xs font-semibold uppercase tracking-[0.08em] text-muted">
            {p.perEvent.title}
          </h2>
          {p.perEvent.items.length ? (
            <ul className="m-0 mt-2 grid list-none grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2 p-0">
              {p.perEvent.items.map((e) => (
                <li key={e.name} className="rounded-2xl bg-white px-3.5 py-2.5">
                  <div className="truncate text-sm font-semibold">{e.name}</div>
                  <div className="font-serif text-[28px] leading-tight">{e.value}</div>
                  <div className="text-[13px] text-muted">{e.detail}</div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="m-0 mt-2 text-sm text-muted">{p.perEvent.empty}</p>
          )}
        </section>
        <section aria-labelledby={`${id}-deadline`} className="rounded-[22px] border border-[#E6DCCB] bg-cream p-[18px]">
          <h2 id={`${id}-deadline`} className="m-0 text-xs font-semibold uppercase tracking-[0.08em] text-muted">
            {d.label}
          </h2>
          <p className="m-0 mt-2 text-[15px]">{d.text}</p>
          {d.edit && (
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                if (!d.edit!.busy) d.edit!.onSave();
              }}
              className="mt-3 flex flex-wrap items-end gap-2"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <label htmlFor={`${id}-deadline-input`} className="text-sm font-medium">
                  {d.edit.inputLabel}
                </label>
                <input
                  id={`${id}-deadline-input`}
                  type="date"
                  value={d.edit.value}
                  min={d.edit.min}
                  max={d.edit.max}
                  aria-invalid={d.edit.error ? true : undefined}
                  aria-describedby={d.edit.error ? `${id}-deadline-error` : undefined}
                  onChange={(e) => d.edit!.onChange(e.target.value)}
                  className={`h-11 w-full min-w-0 rounded-xl border px-3 text-base ${d.edit.error ? "border-[1.5px] border-danger bg-danger-tint" : "border-line bg-white"}`}
                />
              </div>
              <button
                type="submit"
                aria-disabled={d.edit.busy || undefined}
                className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border-0 bg-olive px-4 text-sm font-semibold text-white hover:bg-olive-deep"
              >
                {d.edit.busy && <Spinner />}
                {d.edit.save}
              </button>
              {d.edit.clear && (
                <button
                  type="button"
                  onClick={d.edit.busy ? undefined : d.edit.onClear}
                  className="h-11 cursor-pointer border-0 bg-transparent px-2 text-sm font-semibold text-olive hover:underline"
                >
                  {d.edit.clear}
                </button>
              )}
              {d.edit.error && (
                <p id={`${id}-deadline-error`} className="m-0 flex basis-full items-start gap-1.5 text-[13px] text-danger">
                  <AlertCircleIcon size={16} className="mt-0.5 flex-none" />
                  {d.edit.error}
                </p>
              )}
            </form>
          )}
        </section>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Filter by RSVP" className="flex flex-wrap gap-1 rounded-full bg-[#EDE5D6] p-[5px]">
          {p.tabs.map((t) => (
            <button
              key={t.label}
              type="button"
              aria-pressed={t.current}
              onClick={t.onClick}
              className="cursor-pointer rounded-full border-0 bg-transparent px-4 py-2 text-sm text-muted hover:text-ink aria-pressed:bg-cream aria-pressed:font-semibold aria-pressed:text-ink"
            >
              {t.label} <span className="tabular-nums">{t.count}</span>
            </button>
          ))}
        </nav>
        <div className="flex flex-wrap gap-2">
          <label htmlFor={`${id}-event`} className="sr-only">
            {p.eventFilter.label}
          </label>
          <select
            id={`${id}-event`}
            value={p.eventFilter.value}
            onChange={(e) => p.eventFilter.onChange(e.target.value)}
            className="h-11 max-w-[220px] cursor-pointer rounded-full border border-line bg-cream px-3.5 text-sm font-medium text-ink"
          >
            {p.eventFilter.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <label htmlFor={`${id}-q`} className="sr-only">
            {p.search.label}
          </label>
          <input
            id={`${id}-q`}
            type="search"
            value={p.search.value}
            placeholder={p.search.label}
            onChange={(e) => p.search.onChange(e.target.value)}
            className="h-11 w-[260px] max-w-full rounded-full border border-line bg-cream px-4 text-[15px]"
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-[22px] border border-[#E6DCCB] bg-cream" aria-busy={p.table.loading || undefined}>
        {p.table.problem && (
          <div role="alert" className="m-4 flex gap-3 rounded-[14px] border border-alert-error-line bg-alert-error-bg p-4 text-sm text-alert-error-text">
            <AlertCircleIcon className="mt-px flex-none" />
            <span>{p.table.problem}</span>
          </div>
        )}
        {p.table.rows.length ? (
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <caption className="sr-only">{p.table.caption}</caption>
            <thead>
              <tr>
                {p.table.headers.map((h) => (
                  <th key={h} scope="col" className="border-b border-[#E2D8C6] px-3.5 py-3 text-left text-xs font-semibold uppercase tracking-[0.04em] text-muted">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {p.table.rows.map((r) => (
                <tr key={r.id} className={r.highlight ? "bg-[#F4F0E4]" : undefined}>
                  <td className="border-b border-[#ECE3D3] px-3.5 py-3.5 align-middle">
                    <button
                      type="button"
                      data-household={r.id}
                      aria-label={r.openLabel}
                      aria-busy={r.loading || undefined}
                      onClick={() => p.table.onOpen(r.id)}
                      className="cursor-pointer border-0 bg-transparent p-0 text-left text-[15px] font-semibold text-ink hover:text-olive hover:underline"
                    >
                      {r.name}
                      {r.loading && (
                        <span className="ml-2 inline-block align-middle">
                          <Spinner />
                        </span>
                      )}
                    </button>
                    {r.email && <div className="break-all text-[13px] text-muted">{r.email}</div>}
                  </td>
                  <td className="border-b border-[#ECE3D3] px-3.5 py-3.5 align-middle">{r.guests}</td>
                  <td className="border-b border-[#ECE3D3] px-3.5 py-3.5 align-middle">{r.invited}</td>
                  <td className="border-b border-[#ECE3D3] px-3.5 py-3.5 align-middle">
                    <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${CHIP[r.invitation.tone]}`}>{r.invitation.label}</span>
                  </td>
                  <td className="border-b border-[#ECE3D3] px-3.5 py-3.5 align-middle">
                    <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${CHIP[r.rsvp.tone]}`}>{r.rsvp.label}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="m-0 px-[18px] py-8 text-center text-muted">{p.table.loading ? <Spinner /> : p.table.empty}</p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 px-[18px] py-3.5 text-[13px] text-muted">
          <span role="status">{p.showing}</span>
          {p.more && (
            <button
              type="button"
              onClick={p.more.busy ? undefined : p.more.onClick}
              aria-disabled={p.more.busy || undefined}
              className="inline-flex cursor-pointer items-center gap-2 border-0 bg-transparent p-0 text-[13px] font-semibold text-olive hover:underline"
            >
              {p.more.busy && <Spinner />}
              {p.more.label}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
