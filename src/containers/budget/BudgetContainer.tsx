"use client";

/**
 * Budget (PRD 10): the couple's total, allocations, expenses and payments. Every total on the
 * page comes from the server; after each change the page reloads them rather than adding up here.
 */
import { useState } from "react";
import { BUDGET_NOTES_MAX, CATEGORY_MAX, categoryKey, DEFAULT_CATEGORIES, EXPENSE_TITLE_MAX, PAYMENT_METHOD_LABEL, PAYMENT_METHODS, PAYMENT_NOTE_MAX, type PaymentMethod } from "@/lib/budgetRules";
import { formatINR, parseRupees, rupeesInput } from "@/lib/money";
import { routes } from "@/lib/routes";
import { ApiError, NetworkError } from "@/services/api/errors";
import { budgetService, type BudgetPage, type Expense } from "@/services/budget";
import { BudgetEmpty, BudgetView } from "@/presentation/budget/BudgetView";
import { AllocationsPanel, ExpensePanel } from "@/presentation/budget/Panels";
import type { Notice } from "@/presentation/events/types";
import { budgetContent as c } from "./budgetContent";

const SHOWN = 20;
/** Unique keys for focus requests (Date.now() trips the React purity lint). */
let keyCount = 0;
const nextKey = () => ++keyCount;
const NONE = "none";

interface ExpenseForm {
  title: string;
  category: string;
  eventId: string;
  committed: string;
  estimated: string;
  actual: string;
  notes: string;
}
interface PayForm {
  amount: string;
  date: string;
  method: PaymentMethod;
  note: string;
}
type Errors = Partial<Record<keyof ExpenseForm | "payAmount" | "payDate" | "allocCategory" | "allocAmount" | "total", string>>;

type Panel =
  | { kind: "expense"; expense: Expense | null; form: ExpenseForm; pay: PayForm; errors: Errors; confirm?: boolean }
  | { kind: "alloc"; total: string; edits: Record<string, string>; add: { category: string; eventId: string; amount: string }; errors: Errors };

const emptyForm = (): ExpenseForm => ({ title: "", category: "", eventId: NONE, committed: "", estimated: "", actual: "", notes: "" });
const formOf = (e: Expense): ExpenseForm => ({
  title: e.title,
  category: e.category,
  eventId: e.event?.id ?? NONE,
  committed: rupeesInput(e.committedPaise),
  estimated: rupeesInput(e.estimatedPaise),
  actual: rupeesInput(e.actualPaise),
  notes: e.notes,
});

function messageFor(err: unknown) {
  if (err instanceof ApiError) {
    if (err.status === 429) return c.errors.rateLimited;
    if (err.status === 409 || err.status === 422) return err.message;
    return c.errors.generic;
  }
  return err instanceof NetworkError ? c.errors.offline : c.errors.generic;
}

export function BudgetContainer({ weddingId, initial, couple, today, openExpense }: { weddingId: string; initial: BudgetPage; couple: string; today: string; openExpense?: string }) {
  const [data, setData] = useState(initial);
  const [seed, setSeed] = useState(initial);
  const [by, setBy] = useState<"category" | "event">("category");
  const [eventFilter, setEventFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [notice, setNotice] = useState<{ title: string; body: string }>();
  const [focus, setFocus] = useState<{ key: string; name: string }>();
  const [rowFocus, setRowFocus] = useState<{ key: string; id: string }>();
  const [addFocusKey, setAddFocusKey] = useState<string>();
  const newPay = (): PayForm => ({ amount: "", date: today, method: "upi", note: "" });
  const [panel, setPanel] = useState<Panel | null>(() => {
    const e = openExpense ? initial.expenses.find((x) => x.id === openExpense) : undefined;
    return e ? { kind: "expense", expense: e, form: formOf(e), pay: newPay(), errors: {} } : null;
  });
  const [emptyTotal, setEmptyTotal] = useState("");

  if (initial !== seed) {
    setSeed(initial);
    setData(initial);
    // Keep an open expense in step with the fresh data (it may also have been deleted).
    if (panel?.kind === "expense" && panel.expense) {
      const e = initial.expenses.find((x) => x.id === panel.expense!.id);
      setPanel(e ? { ...panel, expense: e, form: formOf(e) } : null);
    } else if (openExpense && panel?.kind !== "expense") {
      const e = initial.expenses.find((x) => x.id === openExpense);
      if (e) setPanel({ kind: "expense", expense: e, form: formOf(e), pay: newPay(), errors: {} });
    }
  }

  const setUrl = (expenseId?: string) =>
    window.history.replaceState(null, "", expenseId ? `${routes.budget}?${new URLSearchParams({ expense: expenseId })}` : routes.budget);

  async function reload(): Promise<BudgetPage | null> {
    try {
      const fresh = await budgetService.load(weddingId);
      setData(fresh);
      return fresh;
    } catch {
      return null;
    }
  }

  const close = () => {
    const was = panel?.kind === "expense" ? panel.expense?.id : undefined;
    setPanel(null);
    setProblem(undefined);
    setUrl();
    if (was) setRowFocus({ key: `row-${nextKey()}`, id: was });
    else setAddFocusKey(`add-${nextKey()}`);
  };

  const openNew = () => {
    setPanel({ kind: "expense", expense: null, form: emptyForm(), pay: newPay(), errors: {} });
    setProblem(undefined);
    setNotice(undefined);
    setUrl();
    setFocus({ key: `new-${nextKey()}`, name: "title" });
  };
  const open = (id: string) => {
    const e = data.expenses.find((x) => x.id === id);
    if (!e) return;
    setPanel({ kind: "expense", expense: e, form: formOf(e), pay: newPay(), errors: {} });
    setProblem(undefined);
    setNotice(undefined);
    setUrl(id);
    window.scrollTo({ top: 0, behavior: "smooth" });
    setFocus({ key: `open-${nextKey()}`, name: e.outstandingPaise > 0 ? "payAmount" : "title" });
  };
  const openAlloc = () => {
    setPanel({ kind: "alloc", total: rupeesInput(data.summary.totalPaise), edits: {}, add: { category: "", eventId: NONE, amount: "" }, errors: {} });
    setProblem(undefined);
    setNotice(undefined);
    setUrl();
  };

  /** Runs a write, then reloads every total. Handles clashes and refusals the same way each time. */
  async function write(work: () => Promise<void>, onConflictExpenseId?: string) {
    setBusy(true);
    setProblem(undefined);
    try {
      await work();
      return true;
    } catch (err) {
      if (err instanceof ApiError && err.code === "edited_elsewhere" && onConflictExpenseId) {
        const fresh = await reload();
        const e = fresh?.expenses.find((x) => x.id === onConflictExpenseId);
        // Load their values into the form too, so saving again can't overwrite the other change.
        setPanel((p) => (p?.kind === "expense" && e ? { ...p, expense: e, form: formOf(e), pay: newPay(), errors: {} } : p));
        setProblem(e ? c.errors.editedElsewhere : c.errors.gone);
      } else if (err instanceof ApiError && err.status === 404 && onConflictExpenseId) {
        await reload();
        setProblem(c.errors.gone);
      } else {
        setProblem(messageFor(err));
        if (err instanceof ApiError && err.status === 422 && err.details) {
          const map: Record<string, keyof Errors> = { committedPaise: "committed", estimatedPaise: "estimated", actualPaise: "actual", amountPaise: "payAmount", paidAt: "payDate", title: "title", category: "category", totalPaise: "total" };
          const errors: Errors = {};
          for (const [k, v] of Object.entries(err.details)) if (typeof v === "string" && map[k]) errors[map[k]] = v;
          setPanel((p) => (p ? { ...p, errors: { ...p.errors, ...errors } } : p));
          const first = (["title", "category", "committed", "estimated", "actual", "payAmount"] as const).find((k) => errors[k]);
          if (first) setFocus({ key: `server-${nextKey()}`, name: first });
        }
      }
      return false;
    } finally {
      setBusy(false);
    }
  }

  // ----- expense panel -----

  async function saveExpense() {
    if (panel?.kind !== "expense" || busy) return;
    const f = panel.form;
    const committed = parseRupees(f.committed);
    const estimated = parseRupees(f.estimated);
    const actual = parseRupees(f.actual);
    const errors: Errors = {};
    if (!f.title.trim()) errors.title = c.errors.title;
    if (!f.category.trim()) errors.category = c.errors.category;
    if (committed === null || Number.isNaN(committed)) errors.committed = c.errors.committed;
    if (Number.isNaN(estimated)) errors.estimated = c.errors.amount;
    if (Number.isNaN(actual)) errors.actual = c.errors.amount;
    if (Object.keys(errors).length) {
      setPanel({ ...panel, errors });
      setProblem(c.errors.fix);
      setFocus({ key: `fix-${nextKey()}`, name: (["title", "category", "committed", "estimated", "actual"] as const).find((k) => errors[k])! });
      return;
    }
    const input = {
      title: f.title.trim(),
      category: f.category.trim(),
      eventId: f.eventId === NONE ? null : f.eventId,
      committedPaise: committed as number,
      estimatedPaise: estimated,
      actualPaise: actual,
      notes: f.notes.trim(),
    };
    const current = panel.expense;
    let saved: Expense | undefined;
    const ok = await write(async () => {
      saved = current
        ? (await budgetService.updateExpense(weddingId, current.id, { ...input, version: current.version })).expense
        : (await budgetService.addExpense(weddingId, input)).expense;
    }, current?.id);
    if (!ok || !saved) return;
    await reload();
    setNotice(current ? c.notice.saved(saved.title) : c.notice.added(saved.title));
    setPanel({ kind: "expense", expense: saved, form: formOf(saved), pay: newPay(), errors: {} });
    setUrl(saved.id);
    if (!current) setFocus({ key: `saved-${nextKey()}`, name: "payAmount" });
  }

  async function recordPayment() {
    if (panel?.kind !== "expense" || !panel.expense || busy) return;
    const amount = parseRupees(panel.pay.amount);
    const errors: Errors = {};
    if (amount === null || Number.isNaN(amount) || amount <= 0) errors.payAmount = c.errors.payAmount;
    if (!panel.pay.date) errors.payDate = c.errors.date;
    if (Object.keys(errors).length) {
      setPanel({ ...panel, errors });
      setFocus({ key: `pay-${nextKey()}`, name: "payAmount" });
      return;
    }
    const e = panel.expense;
    let saved: Expense | undefined;
    const ok = await write(async () => {
      saved = (await budgetService.addPayment(weddingId, e.id, { version: e.version, amountPaise: amount as number, paidAt: panel.pay.date, method: panel.pay.method, note: panel.pay.note.trim() })).expense;
    }, e.id);
    if (!ok || !saved) return;
    await reload();
    setNotice(c.notice.paid(formatINR(amount as number)));
    setPanel((p) => (p?.kind === "expense" ? { ...p, expense: saved!, form: formOf(saved!), pay: newPay(), errors: {} } : p));
  }

  async function removePayment(paymentId: string) {
    if (panel?.kind !== "expense" || !panel.expense || busy) return;
    const e = panel.expense;
    let saved: Expense | undefined;
    const ok = await write(async () => {
      saved = (await budgetService.removePayment(weddingId, e.id, paymentId, e.version)).expense;
    }, e.id);
    if (!ok || !saved) return;
    await reload();
    setPanel((p) => (p?.kind === "expense" ? { ...p, expense: saved!, form: formOf(saved!) } : p));
  }

  async function deleteExpense() {
    if (panel?.kind !== "expense" || !panel.expense || busy) return;
    const e = panel.expense;
    const ok = await write(() => budgetService.removeExpense(weddingId, e.id), e.id);
    if (!ok) return;
    await reload();
    setNotice(c.notice.deleted(e.title));
    setPanel(null);
    setUrl();
    setAddFocusKey(`del-${nextKey()}`);
  }

  // ----- total and allocations -----

  async function saveTotal(text: string) {
    const v = parseRupees(text);
    if (Number.isNaN(v)) {
      if (panel?.kind === "alloc") setPanel({ ...panel, errors: { ...panel.errors, total: c.errors.amount } });
      else setProblem(c.errors.amount);
      return;
    }
    const ok = await write(() => budgetService.setTotal(weddingId, v));
    if (!ok) return;
    await reload();
    setNotice(c.notice.total(v == null ? "" : formatINR(v)));
    setPanel((p) => (p?.kind === "alloc" ? { ...p, total: rupeesInput(v), errors: { ...p.errors, total: undefined } } : p));
  }

  async function addAllocation() {
    if (panel?.kind !== "alloc") return;
    const amount = parseRupees(panel.add.amount);
    const errors: Errors = {};
    if (!panel.add.category.trim()) errors.allocCategory = c.errors.category;
    if (amount === null || Number.isNaN(amount)) errors.allocAmount = c.errors.amount;
    if (Object.keys(errors).length) {
      setProblem(c.errors.fix); // announced by the panel's alert
      return setPanel({ ...panel, errors: { ...panel.errors, ...errors } });
    }
    const ok = await write(async () => {
      await budgetService.addAllocation(weddingId, { category: panel.add.category.trim(), eventId: panel.add.eventId === NONE ? null : panel.add.eventId, amountPaise: amount as number, notes: "" });
    });
    if (!ok) return;
    await reload();
    setPanel((p) => (p?.kind === "alloc" ? { ...p, add: { category: "", eventId: NONE, amount: "" }, errors: {} } : p));
  }

  async function saveAllocation(id: string) {
    if (panel?.kind !== "alloc") return;
    const amount = parseRupees(panel.edits[id] ?? "");
    if (amount === null || Number.isNaN(amount)) return setProblem(c.errors.amount); // announced by the panel's alert
    const ok = await write(async () => {
      await budgetService.updateAllocation(weddingId, id, { amountPaise: amount });
    });
    if (!ok) return;
    await reload();
    setPanel((p) => {
      if (p?.kind !== "alloc") return p;
      const edits = { ...p.edits };
      delete edits[id];
      return { ...p, edits };
    });
  }

  async function removeAllocation(id: string) {
    const ok = await write(() => budgetService.removeAllocation(weddingId, id));
    if (ok) await reload();
  }

  // ----- view props -----

  const s = data.summary;
  const eventOptions = [{ value: NONE, label: c.expenses.acrossEvents }, ...data.events.map((e) => ({ value: e.id, label: e.name }))];
  const categories = [...new Map([...DEFAULT_CATEGORIES, ...s.byCategory.map((r) => r.name)].map((n): [string, string] => [categoryKey(n), n])).values()];
  const categoryShown = s.byCategory.some((r) => r.key === categoryFilter) ? categoryFilter : "";
  const notice_: Notice | undefined = notice && { ...notice, dismissLabel: c.notice.dismiss, onDismiss: () => setNotice(undefined) };
  const nothingYet = s.totalPaise == null && !data.expenses.length && !data.allocations.length;

  let panelNode = null;
  if (panel?.kind === "expense") {
    const e = panel.expense;
    const f = panel.form;
    const set = (k: keyof ExpenseForm) => (v: string) => setPanel((p) => (p?.kind === "expense" ? { ...p, form: { ...p.form, [k]: v }, errors: { ...p.errors, [k]: undefined } } : p));
    const setPay = (k: keyof PayForm) => (v: string) =>
      setPanel((p) => (p?.kind === "expense" ? { ...p, pay: { ...p.pay, [k]: v }, errors: { ...p.errors, payAmount: k === "amount" ? undefined : p.errors.payAmount, payDate: k === "date" ? undefined : p.errors.payDate } } : p));
    panelNode = (
      <ExpensePanel
        title={e ? e.title : c.panel.newTitle}
        subtitle={e?.display.line}
        closeLabel={c.panel.close}
        onClose={close}
        busy={busy}
        problem={problem}
        focusRequest={focus}
        amountsLegend={c.panel.amounts}
        amountsHint={c.panel.amountsHint}
        fields={{
          title: { label: c.panel.title, value: f.title, error: panel.errors.title, max: EXPENSE_TITLE_MAX, onChange: set("title") },
          category: { label: c.panel.category, value: f.category, error: panel.errors.category, hint: c.panel.categoryHint, options: categories, max: CATEGORY_MAX, onChange: set("category") },
          event: { label: c.panel.event, value: f.eventId, options: eventOptions, onChange: set("eventId") },
          committed: { label: c.panel.committed, value: f.committed, error: panel.errors.committed, onChange: set("committed") },
          estimated: { label: c.panel.estimated, optional: c.panel.optional, value: f.estimated, error: panel.errors.estimated, onChange: set("estimated") },
          actual: { label: c.panel.actual, optional: c.panel.optional, value: f.actual, error: panel.errors.actual, onChange: set("actual") },
          notes: { label: c.panel.notes, optional: c.panel.optional, value: f.notes, max: BUDGET_NOTES_MAX, onChange: set("notes") },
        }}
        submit={{ label: e ? c.panel.save : c.panel.add, busyLabel: e ? c.panel.saving : c.panel.adding, onSubmit: saveExpense }}
        cancel={e ? undefined : { label: c.panel.cancel, onClick: close }}
        figures={
          e
            ? [
                ...(e.display.estimate ? [{ label: c.panel.figures.estimate, value: e.display.estimate, tone: "plain" as const }] : []),
                { label: c.panel.figures.agreed, value: e.display.agreed, tone: "sand" as const },
                ...(e.display.actual ? [{ label: c.panel.figures.actual, value: e.display.actual, tone: "sand" as const }] : []),
                { label: c.panel.figures.paid, value: e.display.paid, tone: "sage" as const },
                { label: c.panel.figures.outstanding, value: e.display.outstanding, tone: "blush" as const },
              ]
            : undefined
        }
        payments={
          e
            ? {
                title: c.panel.payments,
                headers: c.panel.paymentHeaders,
                empty: c.panel.noPayments,
                rows: e.payments.map((p) => ({
                  id: p.id,
                  date: p.display.date,
                  amount: p.display.amount,
                  method: p.display.method,
                  note: p.note,
                  removeLabel: c.panel.removePayment(p.display.amount, p.display.date),
                  onRemove: () => removePayment(p.id),
                })),
                form: {
                  title: c.panel.record,
                  disabled: e.outstandingPaise === 0 ? c.panel.paidInFull : undefined,
                  amount: { label: c.panel.amount, value: panel.pay.amount, error: panel.errors.payAmount, hint: c.panel.amountHint(e.display.outstanding), onChange: setPay("amount") },
                  date: { label: c.panel.date, value: panel.pay.date, error: panel.errors.payDate, max: today, onChange: setPay("date") },
                  method: { label: c.panel.method, value: panel.pay.method, options: PAYMENT_METHODS.map((m) => ({ value: m, label: PAYMENT_METHOD_LABEL[m] })), onChange: setPay("method") },
                  note: { label: c.panel.note, optional: c.panel.optional, value: panel.pay.note, max: PAYMENT_NOTE_MAX, onChange: setPay("note") },
                  submit: { label: c.panel.recordButton, onSubmit: recordPayment },
                },
              }
            : undefined
        }
        remove={
          e
            ? {
                label: c.panel.delete,
                confirming: Boolean(panel.confirm),
                confirmText: c.panel.deleteConfirm(e.title, e.payments.length),
                confirmLabel: c.panel.deleteYes,
                cancelLabel: c.panel.cancel,
                onClick: () => setPanel({ ...panel, confirm: true }),
                onCancel: () => setPanel({ ...panel, confirm: false }),
                onConfirm: deleteExpense,
              }
            : undefined
        }
      />
    );
  } else if (panel?.kind === "alloc") {
    panelNode = (
      <AllocationsPanel
        title={c.alloc.title}
        closeLabel={c.panel.close}
        onClose={close}
        busy={busy}
        problem={problem}
        focusKey="alloc"
        total={{
          title: c.alloc.totalTitle,
          field: { label: c.alloc.total, optional: c.panel.optional, hint: c.alloc.totalHint, value: panel.total, error: panel.errors.total, onChange: (v) => setPanel({ ...panel, total: v, errors: { ...panel.errors, total: undefined } }) },
          save: { label: c.alloc.saveTotal, onClick: () => saveTotal(panel.total) },
          clear: s.totalPaise != null ? { label: c.alloc.clear, onClick: () => saveTotal("") } : undefined,
        }}
        list={{
          title: c.alloc.listTitle,
          status: c.alloc.status(s.display.allocated, s.display.unallocated),
          hint: c.alloc.listHint,
          headers: c.alloc.headers,
          empty: c.alloc.empty,
          rows: data.allocations.map((a) => {
            const value = panel.edits[a.id] ?? rupeesInput(a.amountPaise);
            return {
              id: a.id,
              category: a.category,
              event: a.display.event,
              amount: { label: c.alloc.amount(a.category, a.display.event), value, onChange: (v: string) => setPanel({ ...panel, edits: { ...panel.edits, [a.id]: v } }) },
              dirty: panel.edits[a.id] !== undefined && parseRupees(panel.edits[a.id]) !== a.amountPaise,
              saveLabel: c.alloc.save,
              onSave: () => saveAllocation(a.id),
              removeLabel: c.alloc.remove(a.category, a.display.event),
              onRemove: () => removeAllocation(a.id),
            };
          }),
        }}
        add={{
          title: c.alloc.addTitle,
          category: { label: c.panel.category, value: panel.add.category, error: panel.errors.allocCategory, options: categories, max: CATEGORY_MAX, onChange: (v) => setPanel({ ...panel, add: { ...panel.add, category: v }, errors: { ...panel.errors, allocCategory: undefined } }) },
          event: { label: c.panel.event, value: panel.add.eventId, options: eventOptions, onChange: (v) => setPanel({ ...panel, add: { ...panel.add, eventId: v } }) },
          amount: { label: c.panel.amount, value: panel.add.amount, error: panel.errors.allocAmount, onChange: (v) => setPanel({ ...panel, add: { ...panel.add, amount: v }, errors: { ...panel.errors, allocAmount: undefined } }) },
          submit: { label: c.alloc.addButton, onSubmit: addAllocation },
        }}
      />
    );
  }

  const filtered = data.expenses.filter(
    (e) => (!eventFilter || (eventFilter === NONE ? !e.event : e.event?.id === eventFilter)) && (!categoryShown || categoryKey(e.category) === categoryShown),
  );
  const shown = showAll ? filtered : filtered.slice(0, SHOWN);
  const rows = by === "category" ? s.byCategory : s.byEvent;
  const first = by === "category" ? c.table.category : c.table.event;
  const row = (r: (typeof rows)[number]) => ({ key: r.key, name: r.name, allocated: r.display.allocated, committed: r.display.committed, paid: r.display.paid, outstanding: r.display.outstanding, share: r.share });

  return (
    <BudgetView
      title={c.title}
      subtitle={c.subtitle}
      actions={nothingYet && !panel ? null : { allocations: { label: c.allocations, onClick: openAlloc }, add: { label: c.add, onClick: openNew } }}
      notice={notice_}
      panel={panelNode}
      empty={
        nothingYet && !panel ? (
          <BudgetEmpty
            title={c.empty.title}
            body={c.empty.body}
            total={{
              field: { label: c.empty.totalLabel, optional: c.panel.optional, value: emptyTotal, error: problem, onChange: (v) => { setEmptyTotal(v); setProblem(undefined); } },
              save: { label: c.empty.save, onClick: () => saveTotal(emptyTotal) },
            }}
            add={{ label: c.empty.add, onClick: openNew }}
            footnote={c.empty.footnote(couple)}
          />
        ) : undefined
      }
      tiles={[
        { label: c.tiles.total, value: s.display.total, note: c.tiles.totalNote, tone: "olive" },
        { label: c.tiles.allocated, value: s.display.allocated, note: s.display.unallocated, tone: "sage" },
        { label: c.tiles.committed, value: s.display.committed, note: c.tiles.committedNote, tone: "sand" },
        { label: c.tiles.paid, value: s.display.paid, note: c.tiles.paidNote(s.paymentCount), tone: "sage" },
        { label: c.tiles.outstanding, value: s.display.outstanding, note: c.tiles.outstandingNote, tone: "blush" },
        { label: c.tiles.left, value: s.display.left, note: s.display.leftNote, tone: "plain" },
      ]}
      table={{
        title: by === "category" ? c.table.byCategory : c.table.byEvent,
        groupLabel: c.table.group,
        modes: [
          { label: c.table.category, current: by === "category", onClick: () => setBy("category") },
          { label: c.table.event, current: by === "event", onClick: () => setBy("event") },
        ],
        headers: c.table.headers(first),
        caption: c.table.caption(first),
        rows: rows.map(row),
        total: row(s.totals),
        note: c.table.note,
        empty: c.table.empty,
      }}
      expenses={{
        title: c.expenses.title,
        count: c.expenses.count(data.expenses.length),
        filters: [
          { label: c.expenses.filterEvent, value: eventFilter, options: [{ value: "", label: c.expenses.allEvents }, ...eventOptions], onChange: (v) => { setEventFilter(v); setShowAll(false); } },
          {
            label: c.expenses.filterCategory,
            value: categoryShown,
            options: [{ value: "", label: c.expenses.allCategories }, ...s.byCategory.map((r) => ({ value: r.key, label: r.name }))],
            onChange: (v) => { setCategoryFilter(v); setShowAll(false); },
          },
        ],
        rows: shown.map((e) => ({
          id: e.id,
          title: e.title,
          line: e.display.line,
          amount: e.display.amount,
          status: e.display.status,
          paid: e.outstandingPaise === 0,
          current: panel?.kind === "expense" && panel.expense?.id === e.id,
          openLabel: c.expenses.open(e.title),
        })),
        onOpen: open,
        empty: eventFilter || categoryShown ? c.expenses.empty.filtered : c.expenses.empty.none,
        more: !showAll && filtered.length > SHOWN ? { label: c.expenses.showAll(filtered.length), onClick: () => setShowAll(true) } : undefined,
      }}
      rowFocus={rowFocus}
      addFocusKey={addFocusKey}
    />
  );
}
