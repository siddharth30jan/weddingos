import "server-only";
import { categoryKey, committedOf, outstandingOf, PAYMENT_METHOD_LABEL, type PaymentMethod } from "@/lib/budgetRules";
import { formatINR, formatINRShort } from "@/lib/money";
import type { AllocationDoc } from "../models/BudgetAllocation";
import type { ExpenseDoc } from "../models/Expense";

/** An event as the budget needs it, in event order. */
export interface BudgetEvent {
  id: string;
  name: string;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** A payment day is stored at 00:00 UTC: "2 Nov 2026". */
const dayLabel = (d: Date) => `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
const dayIso = (d: Date) => d.toISOString().slice(0, 10);

export const ACROSS_EVENTS = "Across all events";

export function toExpense(e: ExpenseDoc, events: Map<string, string>) {
  const eventName = e.eventId ? events.get(String(e.eventId)) : undefined;
  const event = e.eventId && eventName ? { id: String(e.eventId), name: eventName } : null;
  const committed = committedOf({ committedPaise: e.committedPaise, actualPaise: e.actualPaise ?? null });
  const outstanding = outstandingOf({ committedPaise: e.committedPaise, actualPaise: e.actualPaise ?? null, paidPaise: e.paidPaise });
  const payments = [...(e.payments ?? [])]
    .sort((a, b) => a.paidAt.getTime() - b.paidAt.getTime())
    .map((p) => ({
      id: String(p._id),
      amountPaise: p.amountPaise,
      paidAt: dayIso(p.paidAt),
      method: p.method as PaymentMethod,
      note: p.note ?? "",
      display: { amount: formatINR(p.amountPaise), date: dayLabel(p.paidAt), method: PAYMENT_METHOD_LABEL[p.method as PaymentMethod] },
    }));
  return {
    id: String(e._id),
    title: e.title,
    category: e.category,
    event,
    estimatedPaise: e.estimatedPaise ?? null,
    committedPaise: e.committedPaise,
    actualPaise: e.actualPaise ?? null,
    paidPaise: e.paidPaise,
    outstandingPaise: outstanding,
    notes: e.notes ?? "",
    payments,
    version: e.updatedAt ? new Date(e.updatedAt).toISOString() : "",
    display: {
      line: [e.category, event?.name ?? ACROSS_EVENTS].join(" · "),
      amount: formatINR(committed),
      estimate: e.estimatedPaise == null ? "" : formatINR(e.estimatedPaise),
      agreed: formatINR(e.committedPaise),
      actual: e.actualPaise == null ? "" : formatINR(e.actualPaise),
      paid: formatINR(e.paidPaise),
      outstanding: formatINR(outstanding),
      status: outstanding === 0 ? "Paid in full" : `${formatINR(outstanding)} to pay`,
    },
  };
}
export type ExpenseView = ReturnType<typeof toExpense>;

interface Totals {
  allocated: number;
  committed: number;
  paid: number;
  outstanding: number;
}
const empty = (): Totals => ({ allocated: 0, committed: 0, paid: 0, outstanding: 0 });

function row(key: string, name: string, t: Totals) {
  return {
    key,
    name,
    allocatedPaise: t.allocated,
    committedPaise: t.committed,
    paidPaise: t.paid,
    outstandingPaise: t.outstanding,
    /** How much of the allocation is committed, 0–100, for the bar. Null with nothing allocated. */
    share: t.allocated > 0 ? Math.min(100, Math.round((t.committed / t.allocated) * 100)) : null,
    display: { allocated: formatINR(t.allocated), committed: formatINR(t.committed), paid: formatINR(t.paid), outstanding: formatINR(t.outstanding) },
  };
}

/**
 * PRD 10.4: every number on the budget page, worked out here from the stored amounts. "Committed"
 * counts each expense's final cost once known, else its agreed quote. Nothing is a limit.
 */
export function summarize(totalPaise: number | null, allocations: AllocationDoc[], expenses: ExpenseDoc[], events: BudgetEvent[]) {
  const all = empty();
  const byCat = new Map<string, { name: string; t: Totals }>();
  const byEvent = new Map<string, Totals>();
  const cat = (name: string) => {
    const key = categoryKey(name);
    if (!byCat.has(key)) byCat.set(key, { name: name.trim(), t: empty() });
    return byCat.get(key)!.t;
  };
  const known = new Set(events.map((e) => e.id));
  const ev = (id: unknown) => {
    const key = id && known.has(String(id)) ? String(id) : "none";
    if (!byEvent.has(key)) byEvent.set(key, empty());
    return byEvent.get(key)!;
  };

  for (const a of allocations) {
    all.allocated += a.amountPaise;
    cat(a.category).allocated += a.amountPaise;
    ev(a.eventId).allocated += a.amountPaise;
  }
  for (const e of expenses) {
    const c = committedOf({ committedPaise: e.committedPaise, actualPaise: e.actualPaise ?? null });
    const o = outstandingOf({ committedPaise: e.committedPaise, actualPaise: e.actualPaise ?? null, paidPaise: e.paidPaise });
    for (const t of [all, cat(e.category), ev(e.eventId)]) {
      t.committed += c;
      t.paid += e.paidPaise;
      t.outstanding += o;
    }
  }

  const left = totalPaise == null ? null : totalPaise - all.committed;
  const unallocated = totalPaise == null ? null : totalPaise - all.allocated;
  const categories = [...byCat.entries()]
    .sort((a, b) => b[1].t.allocated + b[1].t.committed - (a[1].t.allocated + a[1].t.committed) || a[1].name.localeCompare(b[1].name))
    .map(([key, v]) => row(key, v.name, v.t));
  const eventRows = [
    ...events.filter((e) => byEvent.has(e.id)).map((e) => row(e.id, e.name, byEvent.get(e.id)!)),
    ...(byEvent.has("none") ? [row("none", ACROSS_EVENTS, byEvent.get("none")!)] : []),
  ];

  return {
    totalPaise,
    allocatedPaise: all.allocated,
    committedPaise: all.committed,
    paidPaise: all.paid,
    outstandingPaise: all.outstanding,
    leftPaise: left,
    unallocatedPaise: unallocated,
    expenseCount: expenses.length,
    paymentCount: expenses.reduce((n, e) => n + (e.payments?.length ?? 0), 0),
    byCategory: categories,
    byEvent: eventRows,
    totals: row("total", "Total", all),
    display: {
      total: totalPaise == null ? "Not set" : formatINRShort(totalPaise),
      allocated: formatINRShort(all.allocated),
      committed: formatINRShort(all.committed),
      paid: formatINRShort(all.paid),
      outstanding: formatINRShort(all.outstanding),
      left: left == null ? "—" : formatINRShort(left),
      unallocated: unallocated == null ? "" : unallocated >= 0 ? `${formatINR(unallocated)} not allocated` : `${formatINR(-unallocated)} more than your total`,
      leftNote: left == null ? "Set a total to see this" : left >= 0 ? "Total minus committed" : "Committed is above your total",
    },
  };
}
export type BudgetSummary = ReturnType<typeof summarize>;

export function toAllocation(a: AllocationDoc, events: Map<string, string>) {
  const eventName = a.eventId ? events.get(String(a.eventId)) : undefined;
  return {
    id: String(a._id),
    category: a.category,
    event: a.eventId && eventName ? { id: String(a.eventId), name: eventName } : null,
    amountPaise: a.amountPaise,
    notes: a.notes ?? "",
    display: { amount: formatINR(a.amountPaise), event: eventName ?? ACROSS_EVENTS },
  };
}
export type AllocationView = ReturnType<typeof toAllocation>;
