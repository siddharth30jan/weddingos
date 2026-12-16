"use client";

import { useId, useRef, type ReactNode } from "react";
import { AlertCircleIcon, Spinner } from "../auth/icons";
import { useFocusOnce } from "../shared/useFocusOnce";
import { ghostBtn, MoneyInput, primaryBtn } from "./BudgetView";
import type { AllocationsPanelProps, ExpensePanelProps, Tile } from "./types";

const FIG: Record<Tile["tone"], string> = { olive: "bg-sage-tint", sage: "bg-sage-tint", sand: "bg-sand", blush: "bg-blush-tint", plain: "bg-page" };
const input = "h-12 w-full rounded-xl border border-line bg-white px-3.5 text-base text-ink";
const bad = "border-[1.5px] border-danger bg-danger-tint";
const danger = "inline-flex h-10 cursor-pointer items-center rounded-full border-0 bg-danger px-4 text-sm font-semibold text-white hover:bg-alert-error-text";

function Shell({ title, subtitle, closeLabel, onClose, busy, problem, children }: { title: string; subtitle?: string; closeLabel: string; onClose: () => void; busy: boolean; problem?: string; children: ReactNode }) {
  const id = useId();
  return (
    <section
      aria-labelledby={`${id}-h`}
      aria-busy={busy || undefined}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !busy && !(e.target instanceof HTMLSelectElement)) onClose();
      }}
      className="min-w-0 rounded-[22px] border-[1.5px] border-olive bg-paper p-6 shadow-[0_18px_40px_rgba(47,58,28,0.10)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={`${id}-h`} className="m-0 break-words font-serif text-[30px] font-semibold leading-[1.1]">
            {title}
          </h2>
          {subtitle && <p className="m-0 mt-1.5 text-[13px] text-muted">{subtitle}</p>}
        </div>
        <button
          type="button"
          aria-label={closeLabel}
          onClick={busy ? undefined : onClose}
          aria-disabled={busy || undefined}
          className="h-10 w-10 flex-none cursor-pointer rounded-full border-0 bg-page text-xl leading-none text-ink hover:bg-sand"
        >
          ×
        </button>
      </div>
      {problem && (
        <div role="alert" className="mt-4 flex gap-3 rounded-[14px] border border-alert-error-line bg-alert-error-bg p-4 text-sm text-alert-error-text">
          <AlertCircleIcon className="mt-px flex-none" />
          <span>{problem}</span>
        </div>
      )}
      {children}
    </section>
  );
}

function Err({ id, text }: { id: string; text?: string }) {
  return text ? (
    <p id={id} className="m-0 mt-1.5 flex items-start gap-1.5 text-[13px] text-danger">
      <AlertCircleIcon size={16} className="mt-0.5 flex-none" />
      {text}
    </p>
  ) : null;
}

/** Add an expense, or open one: its details and amounts, its payments, and recording a payment. */
export function ExpensePanel(p: ExpensePanelProps) {
  const id = useId();
  const confirmRef = useRef<HTMLButtonElement>(null);
  const fieldIds: Record<string, string> = { title: `${id}-title`, category: `${id}-cat`, committed: `${id}-committed`, estimated: `${id}-est`, actual: `${id}-act`, payAmount: `${id}-pa` };
  useFocusOnce(p.focusRequest?.key, () => {
    const target = p.focusRequest && fieldIds[p.focusRequest.name];
    if (target) document.getElementById(target)?.focus();
  });
  useFocusOnce(p.remove?.confirming ? "confirm" : null, () => confirmRef.current?.focus());
  const f = p.fields;

  return (
    <Shell title={p.title} subtitle={p.subtitle} closeLabel={p.closeLabel} onClose={p.onClose} busy={p.busy} problem={p.problem}>
      {p.figures && (
        <div className="mt-[18px] grid grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-3">
          {p.figures.map((fig) => (
            <div key={fig.label} className={`rounded-2xl p-3.5 ${FIG[fig.tone]}`}>
              <div className="text-[13px] text-muted">{fig.label}</div>
              <div className="text-xl font-semibold">{fig.value}</div>
            </div>
          ))}
        </div>
      )}

      <div className={`mt-5 grid gap-6 ${p.payments ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" : ""}`}>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (!p.busy) p.submit.onSubmit();
          }}
          className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-[18px]"
        >
          <div className="col-span-full">
            <label htmlFor={`${id}-title`} className="mb-1.5 block text-sm font-medium">
              {f.title.label}
            </label>
            <input
              id={`${id}-title`}
              value={f.title.value}
              maxLength={f.title.max}
              autoComplete="off"
              aria-invalid={f.title.error ? true : undefined}
              aria-describedby={f.title.error ? `${id}-title-e` : undefined}
              onChange={(e) => f.title.onChange(e.target.value)}
              className={`${input} ${f.title.error ? bad : ""}`}
            />
            <Err id={`${id}-title-e`} text={f.title.error} />
          </div>
          <div>
            <label htmlFor={`${id}-cat`} className="mb-1.5 block text-sm font-medium">
              {f.category.label}
            </label>
            <input
              id={`${id}-cat`}
              list={`${id}-cats`}
              value={f.category.value}
              maxLength={f.category.max}
              autoComplete="off"
              aria-invalid={f.category.error ? true : undefined}
              aria-describedby={`${id}-cat-h${f.category.error ? ` ${id}-cat-e` : ""}`}
              onChange={(e) => f.category.onChange(e.target.value)}
              className={`${input} ${f.category.error ? bad : ""}`}
            />
            <datalist id={`${id}-cats`}>
              {f.category.options.map((o) => (
                <option key={o} value={o} />
              ))}
            </datalist>
            <p id={`${id}-cat-h`} className="m-0 mt-1.5 text-[13px] text-hint">
              {f.category.hint}
            </p>
            <Err id={`${id}-cat-e`} text={f.category.error} />
          </div>
          <div>
            <label htmlFor={`${id}-ev`} className="mb-1.5 block text-sm font-medium">
              {f.event.label}
            </label>
            <select id={`${id}-ev`} value={f.event.value} onChange={(e) => f.event.onChange(e.target.value)} className={`${input} cursor-pointer`}>
              {f.event.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <fieldset className="col-span-full m-0 min-w-0 border-0 p-0" aria-describedby={`${id}-amt-h`}>
            <legend className="mb-1 text-sm font-medium">{p.amountsLegend}</legend>
            <p id={`${id}-amt-h`} className="m-0 mb-3 text-[13px] text-hint">
              {p.amountsHint}
            </p>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-3.5">
              <MoneyInput id={`${id}-committed`} field={f.committed} />
              <MoneyInput id={`${id}-est`} field={f.estimated} />
              <MoneyInput id={`${id}-act`} field={f.actual} />
            </div>
          </fieldset>
          <div className="col-span-full">
            <label htmlFor={`${id}-notes`} className="mb-1.5 block text-sm font-medium">
              {f.notes.label} <span className="text-[13px] font-normal text-hint">{f.notes.optional}</span>
            </label>
            <input id={`${id}-notes`} value={f.notes.value} maxLength={f.notes.max} onChange={(e) => f.notes.onChange(e.target.value)} className={input} />
          </div>
          <div className="col-span-full flex flex-wrap gap-2.5">
            <button type="submit" aria-disabled={p.busy || undefined} className={primaryBtn}>
              {p.busy ? (
                <>
                  <Spinner />
                  {p.submit.busyLabel}
                </>
              ) : (
                p.submit.label
              )}
            </button>
            {p.cancel && (
              <button type="button" onClick={p.cancel.onClick} className={ghostBtn}>
                {p.cancel.label}
              </button>
            )}
          </div>
        </form>

        {p.payments && (
          <div className="flex min-w-0 flex-col gap-4">
            <section aria-labelledby={`${id}-pay`} className="min-w-0 overflow-x-auto">
              <h3 id={`${id}-pay`} className="m-0 text-base font-semibold">
                {p.payments.title}
              </h3>
              {p.payments.rows.length ? (
                <table className="mt-2 w-full min-w-[420px] border-collapse text-sm">
                  <thead>
                    <tr>
                      {p.payments.headers.map((h, i) => (
                        <th key={h || i} scope="col" className={`border-b border-[#E2D8C6] px-2.5 py-2 text-xs font-semibold uppercase tracking-[0.04em] text-muted ${i === 1 ? "text-right" : "text-left"}`}>
                          {h || <span className="sr-only">Actions</span>}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {p.payments.rows.map((r) => (
                      <tr key={r.id}>
                        <td className="border-b border-[#ECE3D3] px-2.5 py-2.5 whitespace-nowrap">{r.date}</td>
                        <td className="border-b border-[#ECE3D3] px-2.5 py-2.5 text-right whitespace-nowrap">{r.amount}</td>
                        <td className="border-b border-[#ECE3D3] px-2.5 py-2.5 whitespace-nowrap">{r.method}</td>
                        <td className="border-b border-[#ECE3D3] px-2.5 py-2.5 break-words">{r.note}</td>
                        <td className="border-b border-[#ECE3D3] px-2.5 py-2.5 text-right">
                          <button
                            type="button"
                            aria-label={r.removeLabel}
                            onClick={p.busy ? undefined : r.onRemove}
                            aria-disabled={p.busy || undefined}
                            className="min-h-10 cursor-pointer border-0 bg-transparent px-1 text-sm font-semibold text-blush-label hover:underline"
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="m-0 mt-2 text-sm text-muted">{p.payments.empty}</p>
              )}
            </section>
            <form
              noValidate
              aria-labelledby={`${id}-rp`}
              onSubmit={(e) => {
                e.preventDefault();
                if (!p.busy && !p.payments!.form.disabled) p.payments!.form.submit.onSubmit();
              }}
              className="flex flex-col gap-3.5 rounded-[18px] bg-page p-[18px]"
            >
              <h3 id={`${id}-rp`} className="m-0 text-base font-semibold">
                {p.payments.form.title}
              </h3>
              {p.payments.form.disabled ? (
                <p className="m-0 text-sm text-muted">{p.payments.form.disabled}</p>
              ) : (
                <>
                  <MoneyInput id={`${id}-pa`} field={p.payments.form.amount} />
                  <div className="grid grid-cols-2 gap-3">
                    <div className="min-w-0">
                      <label htmlFor={`${id}-pd`} className="mb-1.5 block text-sm font-medium">
                        {p.payments.form.date.label}
                      </label>
                      <input
                        id={`${id}-pd`}
                        type="date"
                        value={p.payments.form.date.value}
                        max={p.payments.form.date.max}
                        aria-invalid={p.payments.form.date.error ? true : undefined}
                        aria-describedby={p.payments.form.date.error ? `${id}-pd-e` : undefined}
                        onChange={(e) => p.payments!.form.date.onChange(e.target.value)}
                        className={`${input} ${p.payments.form.date.error ? bad : ""}`}
                      />
                      <Err id={`${id}-pd-e`} text={p.payments.form.date.error} />
                    </div>
                    <div className="min-w-0">
                      <label htmlFor={`${id}-pm`} className="mb-1.5 block text-sm font-medium">
                        {p.payments.form.method.label}
                      </label>
                      <select id={`${id}-pm`} value={p.payments.form.method.value} onChange={(e) => p.payments!.form.method.onChange(e.target.value)} className={`${input} cursor-pointer`}>
                        {p.payments.form.method.options.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label htmlFor={`${id}-pn`} className="mb-1.5 block text-sm font-medium">
                      {p.payments.form.note.label} <span className="text-[13px] font-normal text-hint">{p.payments.form.note.optional}</span>
                    </label>
                    <input id={`${id}-pn`} value={p.payments.form.note.value} maxLength={p.payments.form.note.max} onChange={(e) => p.payments!.form.note.onChange(e.target.value)} className={input} />
                  </div>
                  <div>
                    <button type="submit" aria-disabled={p.busy || undefined} className={primaryBtn}>
                      {p.payments.form.submit.label}
                    </button>
                  </div>
                </>
              )}
            </form>
          </div>
        )}
      </div>

      {p.remove && (
        <div className="mt-5 border-t border-[#ECE3D3] pt-4">
          {!p.remove.confirming ? (
            <button type="button" onClick={p.busy ? undefined : p.remove.onClick} className="cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-danger hover:underline">
              {p.remove.label}
            </button>
          ) : (
            <div role="group" aria-label={p.remove.label} className="flex flex-col gap-2 rounded-xl border border-alert-error-line bg-alert-error-bg p-3 text-sm text-alert-error-text">
              <p className="m-0">{p.remove.confirmText}</p>
              <div className="flex flex-wrap gap-2">
                <button ref={confirmRef} type="button" onClick={p.remove.onConfirm} className={danger}>
                  {p.remove.confirmLabel}
                </button>
                <button type="button" onClick={p.remove.onCancel} className={`${ghostBtn} h-10`}>
                  {p.remove.cancelLabel}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </Shell>
  );
}

/** The couple's own total, and how they've split it by category and event. */
export function AllocationsPanel(p: AllocationsPanelProps) {
  const id = useId();
  useFocusOnce(p.focusKey, () => document.getElementById(`${id}-total`)?.focus());
  return (
    <Shell title={p.title} closeLabel={p.closeLabel} onClose={p.onClose} busy={p.busy} problem={p.problem}>
      <div className="mt-4 flex flex-wrap items-start gap-6">
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (!p.busy) p.total.save.onClick();
          }}
          className="flex min-w-0 flex-[1_1_280px] flex-col gap-3 rounded-[18px] bg-page p-[18px]"
        >
          <h3 className="m-0 text-base font-semibold">{p.total.title}</h3>
          <MoneyInput
            id={`${id}-total`}
            field={p.total.field}
          />
          <div className="flex flex-wrap gap-2.5">
            <button type="submit" aria-disabled={p.busy || undefined} className={`${primaryBtn} h-10`}>
              {p.total.save.label}
            </button>
            {p.total.clear && (
              <button type="button" onClick={p.busy ? undefined : p.total.clear.onClick} className={`${ghostBtn} h-10`}>
                {p.total.clear.label}
              </button>
            )}
          </div>
        </form>

        <div className="min-w-0 flex-[3_1_520px] overflow-x-auto">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h3 className="m-0 text-base font-semibold">{p.list.title}</h3>
            <span role="status" className="text-[13px] font-semibold text-ink">
              {p.list.status}
            </span>
          </div>
          <p className="m-0 mt-1 text-[13px] text-hint">{p.list.hint}</p>
          {p.list.rows.length ? (
            <table className="mt-2 w-full min-w-[520px] border-collapse text-sm">
              <thead>
                <tr>
                  {p.list.headers.map((h, i) => (
                    <th key={h || i} scope="col" className={`border-b border-[#E2D8C6] px-2.5 py-2 text-xs font-semibold uppercase tracking-[0.04em] text-muted ${i === 2 ? "text-right" : "text-left"}`}>
                      {h || <span className="sr-only">Actions</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {p.list.rows.map((r) => (
                  <tr key={r.id}>
                    <td className="border-b border-[#ECE3D3] px-2.5 py-2 break-words">{r.category}</td>
                    <td className="border-b border-[#ECE3D3] px-2.5 py-2 break-words">{r.event}</td>
                    <td className="w-[170px] border-b border-[#ECE3D3] px-2.5 py-2">
                      <MoneyInput id={`${id}-a-${r.id}`} field={r.amount} compact />
                    </td>
                    <td className="border-b border-[#ECE3D3] px-2.5 py-2 text-right whitespace-nowrap">
                      {r.dirty && (
                        <button type="button" onClick={p.busy ? undefined : r.onSave} className="min-h-10 cursor-pointer border-0 bg-transparent px-1.5 text-sm font-semibold text-olive hover:underline">
                          {r.saveLabel}
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label={r.removeLabel}
                        onClick={p.busy ? undefined : r.onRemove}
                        className="min-h-10 cursor-pointer border-0 bg-transparent px-1.5 text-sm font-semibold text-blush-label hover:underline"
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="m-0 mt-3 text-sm text-muted">{p.list.empty}</p>
          )}
          <form
            noValidate
            aria-label={p.add.title}
            onSubmit={(e) => {
              e.preventDefault();
              if (!p.busy) p.add.submit.onSubmit();
            }}
            className="mt-3.5 flex flex-wrap items-end gap-2.5"
          >
            <div className="min-w-[150px] flex-1">
              <label htmlFor={`${id}-nc`} className="mb-1.5 block text-sm font-medium">
                {p.add.category.label}
              </label>
              <input
                id={`${id}-nc`}
                list={`${id}-ncs`}
                value={p.add.category.value}
                maxLength={p.add.category.max}
                autoComplete="off"
                aria-invalid={p.add.category.error ? true : undefined}
                aria-describedby={p.add.category.error ? `${id}-nc-e` : undefined}
                onChange={(e) => p.add.category.onChange(e.target.value)}
                className={`${input} ${p.add.category.error ? bad : ""}`}
              />
              <datalist id={`${id}-ncs`}>
                {p.add.category.options.map((o) => (
                  <option key={o} value={o} />
                ))}
              </datalist>
              <Err id={`${id}-nc-e`} text={p.add.category.error} />
            </div>
            <div className="min-w-[150px] flex-1">
              <label htmlFor={`${id}-ne`} className="mb-1.5 block text-sm font-medium">
                {p.add.event.label}
              </label>
              <select id={`${id}-ne`} value={p.add.event.value} onChange={(e) => p.add.event.onChange(e.target.value)} className={`${input} cursor-pointer`}>
                {p.add.event.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="min-w-[140px] flex-1">
              <MoneyInput id={`${id}-na`} field={p.add.amount} />
            </div>
            <button type="submit" className={`${ghostBtn} flex-none`}>
              {p.add.submit.label}
            </button>
          </form>
        </div>
      </div>
    </Shell>
  );
}
