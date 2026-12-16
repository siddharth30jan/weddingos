import "server-only";
import { isValidObjectId, Types, type ClientSession } from "mongoose";
import { categoryKey, committedOf, MAX_ALLOCATIONS, MAX_EXPENSES, MAX_PAYMENTS, outstandingOf } from "@/lib/budgetRules";
import { formatINR } from "@/lib/money";
import type { PublicUser } from "../auth/session";
import { connectDb } from "../db/connect";
import { inTransaction } from "../db/transaction";
import { ActivityLog } from "../models/ActivityLog";
import { BudgetAllocation, type AllocationDoc } from "../models/BudgetAllocation";
import { WeddingEvent } from "../models/Event";
import { Expense, type ExpenseDoc } from "../models/Expense";
import { Wedding } from "../models/Wedding";
import { summarize, toAllocation, toExpense, type BudgetEvent } from "./present";
import type { AllocationInput, AllocationPatch, ExpenseInput, ExpensePatch, PaymentInput } from "./schemas";

export type WeddingRef = { _id: Types.ObjectId; budget?: { totalPaise?: number | null } | null };

/** One budget for every budget write per wedding per day. */
export const budgetWriteBudget = (weddingId: string) => ({ key: `budget:write:wedding:${weddingId}`, limit: 2000, windowSeconds: 86_400 });

type Problem = { field: string; message: string };
class Refused extends Error {
  constructor(readonly problem: Problem) {
    super(problem.message);
  }
}

async function eventsOf(weddingId: Types.ObjectId, session?: ClientSession): Promise<BudgetEvent[]> {
  const q = WeddingEvent.find({ weddingId }, { name: 1 }).sort({ startAt: 1, _id: 1 });
  if (session) q.session(session);
  return (await q.lean()).map((e) => ({ id: String(e._id), name: e.name }));
}
const nameMap = (events: BudgetEvent[]) => new Map(events.map((e) => [e.id, e.name]));

async function log(session: ClientSession, weddingId: Types.ObjectId, user: PublicUser, action: string, target: { kind: string; id: Types.ObjectId; label: string } | null, summary: string) {
  await ActivityLog.create(
    [{ weddingId, actor: { kind: "user", userId: user.id, name: user.name }, module: "budget", action, ...(target ? { target } : {}), summary }],
    { session },
  );
}

/** The event must belong to this wedding (null = across all events). Checked inside the write. */
async function checkEvent(weddingId: Types.ObjectId, eventId: string | null | undefined, session: ClientSession) {
  if (!eventId) return;
  if (!(await WeddingEvent.exists({ _id: eventId, weddingId }).session(session))) {
    throw new Refused({ field: "eventId", message: "That event isn't in this wedding any more" });
  }
}

/** Everything the Budget page shows (PRD 10.4): the summary, allocations, expenses and events. */
export async function budgetOf(wedding: WeddingRef) {
  await connectDb();
  const [events, allocations, expenses] = await Promise.all([
    eventsOf(wedding._id),
    BudgetAllocation.find({ weddingId: wedding._id }).sort({ createdAt: 1, _id: 1 }).lean().then((d) => d as unknown as AllocationDoc[]),
    Expense.find({ weddingId: wedding._id }).sort({ createdAt: -1, _id: -1 }).lean().then((d) => d as unknown as ExpenseDoc[]),
  ]);
  const names = nameMap(events);
  return {
    summary: summarize(wedding.budget?.totalPaise ?? null, allocations, expenses, events),
    allocations: allocations.map((a) => toAllocation(a, names)),
    expenses: expenses.map((e) => toExpense(e, names)),
    events,
  };
}
export type BudgetPage = Awaited<ReturnType<typeof budgetOf>>;

/** Sets or clears the couple's own total (PRD 10.1). No caps or checks against spending. */
export async function setTotal(wedding: WeddingRef, user: PublicUser, totalPaise: number | null) {
  await connectDb();
  await inTransaction(async (session) => {
    await Wedding.updateOne(
      { _id: wedding._id },
      totalPaise == null ? { $unset: { "budget.totalPaise": 1 } } : { $set: { "budget.totalPaise": totalPaise } },
      { session },
    );
    await log(session, wedding._id, user, "total_set", null, totalPaise == null ? `${user.name} cleared the total budget` : `${user.name} set the total budget to ${formatINR(totalPaise)}`);
  });
}

// ----- allocations -----

export type WriteResult<T> = { status: "ok"; value: T } | { status: "not_found" } | { status: "conflict" } | { status: "too_many" } | { status: "invalid"; problem: Problem };

async function run<T>(work: (session: ClientSession) => Promise<WriteResult<T>>): Promise<WriteResult<T>> {
  await connectDb();
  try {
    return await inTransaction(work);
  } catch (err) {
    if (err instanceof Refused) return { status: "invalid", problem: err.problem };
    throw err;
  }
}

export async function addAllocation(wedding: WeddingRef, user: PublicUser, input: AllocationInput) {
  return run(async (session) => {
    if ((await BudgetAllocation.countDocuments({ weddingId: wedding._id }).session(session)) >= MAX_ALLOCATIONS) return { status: "too_many" as const };
    await checkEvent(wedding._id, input.eventId, session);
    const [a] = await BudgetAllocation.create(
      [{ weddingId: wedding._id, category: input.category, categoryLower: categoryKey(input.category), eventId: input.eventId ?? undefined, amountPaise: input.amountPaise, notes: input.notes, createdBy: user.id }],
      { session },
    );
    await log(session, wedding._id, user, "allocation_added", { kind: "allocation", id: a._id, label: input.category }, `${user.name} allocated ${formatINR(input.amountPaise)} to ${input.category}`);
    return { status: "ok" as const, value: toAllocation(a.toObject() as unknown as AllocationDoc, nameMap(await eventsOf(wedding._id, session))) };
  });
}

export async function updateAllocation(wedding: WeddingRef, user: PublicUser, id: string, input: AllocationPatch) {
  if (!isValidObjectId(id)) return { status: "not_found" as const };
  return run(async (session) => {
    await checkEvent(wedding._id, input.eventId, session);
    if (Object.values(input).every((v) => v === undefined)) {
      const same = (await BudgetAllocation.findOne({ _id: id, weddingId: wedding._id }).session(session).lean()) as unknown as AllocationDoc | null;
      return same ? { status: "ok" as const, value: toAllocation(same, nameMap(await eventsOf(wedding._id, session))) } : { status: "not_found" as const };
    }
    const set: Record<string, unknown> = {};
    const unset: Record<string, 1> = {};
    if (input.category !== undefined) Object.assign(set, { category: input.category, categoryLower: categoryKey(input.category) });
    if (input.amountPaise !== undefined) set.amountPaise = input.amountPaise;
    if (input.notes !== undefined) set.notes = input.notes;
    if (input.eventId !== undefined) {
      if (input.eventId) set.eventId = new Types.ObjectId(input.eventId);
      else unset.eventId = 1;
    }
    const a = (await BudgetAllocation.findOneAndUpdate(
      { _id: id, weddingId: wedding._id },
      { ...(Object.keys(set).length ? { $set: set } : {}), ...(Object.keys(unset).length ? { $unset: unset } : {}) },
      { returnDocument: "after", runValidators: true, session },
    ).lean()) as unknown as AllocationDoc | null;
    if (!a) return { status: "not_found" as const };
    await log(session, wedding._id, user, "allocation_updated", { kind: "allocation", id: a._id, label: a.category }, `${user.name} changed the ${a.category} allocation`);
    return { status: "ok" as const, value: toAllocation(a, nameMap(await eventsOf(wedding._id, session))) };
  });
}

export async function deleteAllocation(wedding: WeddingRef, user: PublicUser, id: string): Promise<boolean> {
  if (!isValidObjectId(id)) return false;
  await connectDb();
  return inTransaction(async (session) => {
    const a = await BudgetAllocation.findOneAndDelete({ _id: id, weddingId: wedding._id }, { session }).lean();
    if (!a) return false;
    await log(session, wedding._id, user, "allocation_deleted", { kind: "allocation", id: a._id, label: a.category }, `${user.name} removed the ${a.category} allocation`);
    return true;
  });
}

// ----- expenses -----

export async function addExpense(wedding: WeddingRef, user: PublicUser, input: ExpenseInput) {
  return run(async (session) => {
    if ((await Expense.countDocuments({ weddingId: wedding._id }).session(session)) >= MAX_EXPENSES) return { status: "too_many" as const };
    await checkEvent(wedding._id, input.eventId, session);
    const [e] = await Expense.create(
      [
        {
          weddingId: wedding._id,
          title: input.title,
          category: input.category,
          categoryLower: categoryKey(input.category),
          eventId: input.eventId ?? undefined,
          committedPaise: input.committedPaise,
          estimatedPaise: input.estimatedPaise ?? undefined,
          actualPaise: input.actualPaise ?? undefined,
          notes: input.notes,
          createdBy: user.id,
        },
      ],
      { session },
    );
    await log(session, wedding._id, user, "expense_added", { kind: "expense", id: e._id, label: input.title }, `${user.name} added ${input.title} (${formatINR(input.committedPaise)})`);
    return { status: "ok" as const, value: toExpense(e.toObject() as unknown as ExpenseDoc, nameMap(await eventsOf(wedding._id, session))) };
  });
}

export async function expenseOf(wedding: WeddingRef, id: string) {
  if (!isValidObjectId(id)) return null;
  await connectDb();
  const e = (await Expense.findOne({ _id: id, weddingId: wedding._id }).lean()) as unknown as ExpenseDoc | null;
  return e ? toExpense(e, nameMap(await eventsOf(wedding._id))) : null;
}

/**
 * Claims the expense at `version` (409 if it changed since), applies `change`, and returns the
 * expense as saved. A change that would leave it overpaid is refused: payments can't exceed
 * the final cost, or the agreed quote until there is one.
 */
async function changeExpense(
  wedding: WeddingRef,
  id: string,
  version: string,
  change: (e: ExpenseDoc, session: ClientSession) => Promise<{ update: Record<string, unknown>; summary: string; action: string } | null>,
  user: PublicUser,
) {
  if (!isValidObjectId(id)) return { status: "not_found" as const };
  const at = new Date(version);
  if (Number.isNaN(at.getTime())) return { status: "conflict" as const };
  return run(async (session) => {
    const current = (await Expense.findOne({ _id: id, weddingId: wedding._id }).session(session).lean()) as unknown as ExpenseDoc | null;
    if (!current) return { status: "not_found" as const };
    if (current.updatedAt?.getTime() !== at.getTime()) return { status: "conflict" as const };
    const plan = await change(current, session);
    if (!plan) return { status: "ok" as const, value: toExpense(current, nameMap(await eventsOf(wedding._id, session))) };
    const saved = (await Expense.findOneAndUpdate({ _id: id, weddingId: wedding._id, updatedAt: at }, plan.update, {
      returnDocument: "after",
      runValidators: true,
      session,
    }).lean()) as unknown as ExpenseDoc | null;
    if (!saved) return { status: "conflict" as const };
    if (saved.paidPaise > committedOf({ committedPaise: saved.committedPaise, actualPaise: saved.actualPaise ?? null })) {
      throw new Refused({
        field: saved.actualPaise != null ? "actualPaise" : "committedPaise",
        message: `That's less than what's already paid (${formatINR(saved.paidPaise)}). Remove a payment first, or enter at least that much`,
      });
    }
    await log(session, wedding._id, user, plan.action, { kind: "expense", id: saved._id, label: saved.title }, plan.summary);
    return { status: "ok" as const, value: toExpense(saved, nameMap(await eventsOf(wedding._id, session))) };
  });
}

export async function updateExpense(wedding: WeddingRef, user: PublicUser, id: string, input: ExpensePatch) {
  return changeExpense(
    wedding,
    id,
    input.version,
    async (e, session) => {
      await checkEvent(wedding._id, input.eventId, session);
      const set: Record<string, unknown> = {};
      const unset: Record<string, 1> = {};
      const fields: string[] = [];
      const put = (k: string, v: unknown, old: unknown) => {
        if (v === undefined || v === old || (v === null && old == null)) return;
        fields.push(k);
        if (v === null) unset[k] = 1;
        else set[k] = v;
      };
      put("title", input.title, e.title);
      if (input.category !== undefined && input.category !== e.category) {
        fields.push("category");
        Object.assign(set, { category: input.category, categoryLower: categoryKey(input.category) });
      }
      if (input.eventId !== undefined && input.eventId !== (e.eventId ? String(e.eventId) : null)) {
        fields.push("eventId");
        if (input.eventId) set.eventId = new Types.ObjectId(input.eventId);
        else unset.eventId = 1;
      }
      put("committedPaise", input.committedPaise, e.committedPaise);
      put("estimatedPaise", input.estimatedPaise, e.estimatedPaise ?? null);
      put("actualPaise", input.actualPaise, e.actualPaise ?? null);
      put("notes", input.notes, e.notes ?? "");
      if (!fields.length) return null; // nothing changed: no write, no new version
      return {
        update: { ...(Object.keys(set).length ? { $set: set } : {}), ...(Object.keys(unset).length ? { $unset: unset } : {}) },
        action: "expense_updated",
        summary: `${user.name} updated ${input.title ?? e.title}`,
      };
    },
    user,
  );
}

export async function deleteExpense(wedding: WeddingRef, user: PublicUser, id: string): Promise<boolean> {
  if (!isValidObjectId(id)) return false;
  await connectDb();
  return inTransaction(async (session) => {
    const e = await Expense.findOneAndDelete({ _id: id, weddingId: wedding._id }, { session }).lean();
    if (!e) return false;
    await log(session, wedding._id, user, "expense_deleted", { kind: "expense", id: e._id, label: e.title }, `${user.name} deleted ${e.title}`);
    return true;
  });
}

export async function addPayment(wedding: WeddingRef, user: PublicUser, id: string, input: PaymentInput) {
  return changeExpense(
    wedding,
    id,
    input.version,
    async (e) => {
      if ((e.payments?.length ?? 0) >= MAX_PAYMENTS) throw new Refused({ field: "amountPaise", message: `An expense can have up to ${MAX_PAYMENTS} payments` });
      const left = outstandingOf({ committedPaise: e.committedPaise, actualPaise: e.actualPaise ?? null, paidPaise: e.paidPaise });
      if (input.amountPaise > left) {
        throw new Refused({ field: "amountPaise", message: left === 0 ? "This expense is already paid in full. Update the final cost if it changed" : `That's more than the ${formatINR(left)} still to pay. Update the final cost if it changed` });
      }
      return {
        update: {
          $push: { payments: { amountPaise: input.amountPaise, paidAt: new Date(`${input.paidAt}T00:00:00Z`), method: input.method, note: input.note, recordedBy: user.id } },
          $inc: { paidPaise: input.amountPaise },
        },
        action: "payment_added",
        summary: `${user.name} recorded a payment of ${formatINR(input.amountPaise)} for ${e.title}`,
      };
    },
    user,
  );
}

export async function removePayment(wedding: WeddingRef, user: PublicUser, id: string, paymentId: string, version: string) {
  return changeExpense(
    wedding,
    id,
    version,
    async (e) => {
      const p = (e.payments ?? []).find((x) => String(x._id) === paymentId);
      if (!p) throw new Refused({ field: "payment", message: "That payment isn't on this expense any more" });
      return {
        update: { $pull: { payments: { _id: p._id } }, $inc: { paidPaise: -p.amountPaise } },
        action: "payment_removed",
        summary: `${user.name} removed a payment of ${formatINR(p.amountPaise)} from ${e.title}`,
      };
    },
    user,
  );
}
