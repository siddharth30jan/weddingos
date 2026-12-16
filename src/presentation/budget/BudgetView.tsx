"use client";

import Link from "next/link";
import { useId, useRef } from "react";
import { AlertCircleIcon } from "../auth/icons";
import { NoticeBanner } from "../events/NoticeBanner";
import { useFocusOnce } from "../shared/useFocusOnce";
import type { BudgetEmptyProps, BudgetPrivateProps, BudgetViewProps, MoneyField, Tile } from "./types";

const TILE: Record<Tile["tone"], string> = {
  olive: "bg-olive text-cream",
  sage: "bg-sage-tint",
  sand: "bg-sand",
  blush: "bg-blush-tint",
  plain: "border border-[#E2D8C6] bg-cream",
};
const BARS = ["bg-olive", "bg-[#8A9868]", "bg-[#D9906C]", "bg-[#C9B27A]", "bg-[#B7C29A]", "bg-[#EBC9BE]", "bg-[#D9CDB7]"];
export const ghostBtn =
  "inline-flex h-[46px] cursor-pointer items-center justify-center gap-2 rounded-full border border-line-strong bg-cream px-[18px] text-[15px] font-medium text-ink no-underline hover:border-olive aria-disabled:cursor-not-allowed aria-disabled:opacity-70";
export const primaryBtn =
  "inline-flex h-[46px] cursor-pointer items-center justify-center gap-2 rounded-full border-0 bg-olive px-[22px] text-[15px] font-semibold text-white hover:bg-olive-deep aria-disabled:cursor-not-allowed aria-disabled:opacity-80";

/** A rupee amount box: "₹" shown in front, typed as text so "1,20,000" works. */
export function MoneyInput({ id, field, inputRef, compact }: { id: string; field: MoneyField; inputRef?: (el: HTMLInputElement | null) => void; compact?: boolean }) {
  const describedBy = [field.error ? `${id}-error` : "", field.hint ? `${id}-hint` : ""].filter(Boolean).join(" ") || undefined;
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className={compact ? "sr-only" : "text-sm font-medium text-ink"}>
        {field.label}
        {field.optional && <span className="ml-1.5 text-[13px] font-normal text-hint">{field.optional}</span>}
      </label>
      <div className="relative">
        <span aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">
          ₹
        </span>
        <input
          ref={inputRef}
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={field.value}
          aria-invalid={field.error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(e) => field.onChange(e.target.value)}
          className={`w-full rounded-xl border pl-8 pr-3 text-base text-ink ${compact ? "h-10 text-right" : "h-12"} ${field.error ? "border-[1.5px] border-danger bg-danger-tint" : "border-line bg-white"}`}
        />
      </div>
      {field.hint && (
        <p id={`${id}-hint`} className="m-0 text-[13px] text-hint">
          {field.hint}
        </p>
      )}
      {field.error && (
        <p id={`${id}-error`} className="m-0 flex items-start gap-1.5 text-[13px] text-danger">
          <AlertCircleIcon size={16} className="mt-0.5 flex-none" />
          {field.error}
        </p>
      )}
    </div>
  );
}

/** Budget (PRD 10). Pure presentation. */
export function BudgetView(p: BudgetViewProps) {
  const id = useId();
  const addButton = useRef<HTMLButtonElement>(null);
  useFocusOnce(p.addFocusKey, () => addButton.current?.focus());
  useFocusOnce(p.rowFocus?.key, () => p.rowFocus && document.querySelector<HTMLButtonElement>(`[data-expense="${CSS.escape(p.rowFocus.id)}"]`)?.focus());
  const t = p.table;
  const cell = "border-b border-[#ECE3D3] px-3 py-3 text-right whitespace-nowrap";

  return (
    <div className="flex flex-col gap-[22px]">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="m-0 font-serif text-[clamp(2.25rem,5vw,2.75rem)] font-medium leading-[1.1]">{p.title}</h1>
          <p className="m-0 mt-1 text-muted">{p.subtitle}</p>
        </div>
        {p.actions && (
          <div className="flex flex-wrap gap-2.5">
            <button type="button" onClick={p.actions.allocations.onClick} className={ghostBtn}>
              {p.actions.allocations.label}
            </button>
            <button ref={addButton} type="button" onClick={p.actions.add.onClick} className={primaryBtn}>
              + {p.actions.add.label}
            </button>
          </div>
        )}
      </header>

      {p.notice && <NoticeBanner {...p.notice} />}
      {p.panel}
      {p.empty}

      {!p.empty && (
        <>
          <section aria-label="Budget summary" className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
            {p.tiles.map((tile) => (
              <div key={tile.label} className={`rounded-[20px] p-[18px] ${TILE[tile.tone]}`}>
                <div className={`text-[13px] ${tile.tone === "olive" ? "text-on-olive" : "text-muted"}`}>{tile.label}</div>
                <div className="font-serif text-[34px] leading-[1.1]">{tile.value}</div>
                <div className={`text-[13px] ${tile.tone === "olive" ? "text-sage-soft" : "text-muted"}`}>{tile.note}</div>
              </div>
            ))}
          </section>

          <div className="flex flex-wrap items-start gap-4">
            <section aria-labelledby={`${id}-table`} className="min-w-0 flex-[3_1_560px] overflow-x-auto rounded-[22px] border border-[#E6DCCB] bg-cream p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 id={`${id}-table`} className="m-0 font-serif text-[28px] font-semibold leading-[1.1]">
                  {t.title}
                </h2>
                <div role="group" aria-label={t.groupLabel} className="flex rounded-full bg-[#EDE5D6] p-1">
                  {t.modes.map((m) => (
                    <button
                      key={m.label}
                      type="button"
                      aria-pressed={m.current}
                      onClick={m.onClick}
                      className="cursor-pointer rounded-full border-0 bg-transparent px-3.5 py-[7px] text-[13px] font-medium text-muted aria-pressed:bg-cream aria-pressed:font-semibold aria-pressed:text-ink"
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
              {t.rows.length ? (
                <table className="mt-3 w-full min-w-[620px] border-collapse text-sm">
                  <caption className="sr-only">{t.caption}</caption>
                  <thead>
                    <tr>
                      {t.headers.map((h, i) => (
                        <th key={h} scope="col" className={`border-b border-[#E2D8C6] px-3 py-2.5 text-xs font-semibold uppercase tracking-[0.04em] text-muted ${i ? "text-right" : "text-left"}`}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {t.rows.map((r, i) => (
                      <tr key={r.key}>
                        <th scope="row" className="w-[34%] border-b border-[#ECE3D3] px-3 py-3 text-left font-semibold">
                          {r.name}
                          {r.share != null && (
                            <div aria-hidden="true" className="mt-2 h-1.5 rounded-full bg-[#ECE3D3]">
                              <div className={`h-1.5 rounded-full ${BARS[i % BARS.length]}`} style={{ width: `${r.share}%` }} />
                            </div>
                          )}
                        </th>
                        <td className={cell}>{r.allocated}</td>
                        <td className={cell}>{r.committed}</td>
                        <td className={cell}>{r.paid}</td>
                        <td className={cell}>{r.outstanding}</td>
                      </tr>
                    ))}
                    <tr className="font-semibold">
                      <th scope="row" className="px-3 py-3 text-left">
                        {t.total.name}
                      </th>
                      <td className="px-3 py-3 text-right">{t.total.allocated}</td>
                      <td className="px-3 py-3 text-right">{t.total.committed}</td>
                      <td className="px-3 py-3 text-right">{t.total.paid}</td>
                      <td className="px-3 py-3 text-right">{t.total.outstanding}</td>
                    </tr>
                  </tbody>
                </table>
              ) : (
                <p className="m-0 mt-3 text-muted">{t.empty}</p>
              )}
              <p className="m-0 mt-3 text-[13px] text-muted">{t.note}</p>
            </section>

            <section aria-labelledby={`${id}-exp`} className="min-w-0 flex-[2_1_380px] rounded-[22px] border border-[#E6DCCB] bg-cream p-6">
              <div className="flex items-baseline justify-between gap-3">
                <h2 id={`${id}-exp`} className="m-0 font-serif text-[28px] font-semibold leading-[1.1]">
                  {p.expenses.title}
                </h2>
                <span className="text-[13px] text-muted">{p.expenses.count}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {p.expenses.filters.map((f, i) => (
                  <div key={f.label} className="min-w-[140px] flex-1">
                    <label htmlFor={`${id}-f${i}`} className="sr-only">
                      {f.label}
                    </label>
                    <select
                      id={`${id}-f${i}`}
                      value={f.value}
                      onChange={(e) => f.onChange(e.target.value)}
                      className="h-10 w-full cursor-pointer rounded-full border border-line bg-white px-3.5 text-sm text-ink"
                    >
                      {f.options.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
              {p.expenses.rows.length ? (
                <ul className="m-0 mt-2.5 list-none p-0">
                  {p.expenses.rows.map((r) => (
                    <li key={r.id} className={`flex items-center gap-3.5 border-t border-[#ECE3D3] py-3 ${r.current ? "-mx-3 rounded-xl bg-[#F4F0E4] px-3" : ""}`}>
                      <span className="min-w-0 flex-1">
                        <button
                          type="button"
                          data-expense={r.id}
                          aria-label={r.openLabel}
                          onClick={() => p.expenses.onOpen(r.id)}
                          className="cursor-pointer border-0 bg-transparent p-0 text-left text-[15px] font-semibold text-ink hover:text-olive hover:underline"
                        >
                          {r.title}
                        </button>
                        <br />
                        <span className="text-[13px] text-muted">{r.line}</span>
                      </span>
                      <span className="whitespace-nowrap text-right">
                        {r.amount}
                        <br />
                        <span className={`text-xs font-semibold ${r.paid ? "text-olive-deep" : "text-blush-label"}`}>{r.status}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="m-0 mt-3 text-muted">{p.expenses.empty}</p>
              )}
              {p.expenses.more && (
                <button type="button" onClick={p.expenses.more.onClick} className="mt-3 cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-olive hover:underline">
                  {p.expenses.more.label}
                </button>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}

/** A new wedding with nothing in the budget yet. */
export function BudgetEmpty(p: BudgetEmptyProps) {
  const id = useId();
  return (
    <section className="flex flex-wrap items-center gap-7 rounded-[22px] border border-[#E6DCCB] bg-cream p-9">
      <div className="min-w-0 flex-[2_1_360px]">
        <h2 className="m-0 font-serif text-[34px] font-semibold leading-[1.1]">{p.title}</h2>
        <p className="m-0 mt-2.5 max-w-[520px] text-muted">{p.body}</p>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            p.total.save.onClick();
          }}
          className="mt-5 flex max-w-[520px] flex-wrap items-end gap-2.5"
        >
          <div className="min-w-[220px] flex-1">
            <MoneyInput id={`${id}-total`} field={p.total.field} />
          </div>
          <button type="submit" className={primaryBtn}>
            {p.total.save.label}
          </button>
        </form>
        <p className="m-0 mt-[18px]">
          <button type="button" onClick={p.add.onClick} className={ghostBtn}>
            + {p.add.label}
          </button>
        </p>
        <p className="m-0 mt-4 text-[13px] text-muted">{p.footnote}</p>
      </div>
      <div aria-hidden="true" className="flex flex-1 basis-[220px] justify-center">
        <svg width="200" height="160" viewBox="0 0 200 160">
          <rect x="20" y="30" width="160" height="110" rx="18" fill="#E3E7D2" />
          <rect x="20" y="58" width="160" height="12" fill="#B7C29A" />
          <rect x="40" y="96" width="50" height="10" rx="5" fill="#8A9868" />
          <circle cx="150" cy="40" r="22" fill="#EBC9BE" />
        </svg>
      </div>
    </section>
  );
}

/** A member opening the budget: it belongs to the bride and groom (PRD 3.7). */
export function BudgetPrivate(p: BudgetPrivateProps) {
  return (
    <section className="max-w-[640px] rounded-[22px] border border-[#E6DCCB] bg-cream p-8">
      <h1 className="m-0 font-serif text-[40px] font-medium leading-[1.1]">{p.title}</h1>
      <p className="m-0 mt-2.5 text-muted">{p.body}</p>
      <p className="m-0 mt-5">
        <Link href={p.back.href} className={ghostBtn}>
          {p.back.label}
        </Link>
      </p>
    </section>
  );
}
