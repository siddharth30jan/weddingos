import "server-only";
import { isValidObjectId, type ClientSession, type Types } from "mongoose";
import { inTransaction } from "../db/transaction";
import { MAX_TASKS, STATUS_LABEL, TASK_HISTORY_MAX, type TaskStatus } from "@/lib/taskRules";
import { MAX_YEARS_AHEAD, addYears } from "@/lib/weddingRules";
import { taskRoute } from "@/lib/routes";
import type { PublicUser } from "../auth/session";
import { hitAll } from "../auth/rateLimit";
import { connectDb } from "../db/connect";
import { sendEmail } from "../email/send";
import { taskAssignedEmail } from "../email/templates";
import { appUrl } from "../http/appUrl";
import { ActivityLog } from "../models/ActivityLog";
import { WeddingEvent } from "../models/Event";
import { Task, type TaskDoc } from "../models/Task";
import { User } from "../models/User";
import { WorkspaceMember } from "../models/WorkspaceMember";
import { parseDay, todayIn } from "../weddings/dates";
import type { CreateTaskInput, UpdateTaskInput } from "./schemas";
import { toPublicTask, type PublicTask, type TaskContext } from "./present";

type WeddingRef = { _id: Types.ObjectId; timezone?: string | null; partners?: { name: string; role: string }[] };
const zoneOf = (w: WeddingRef) => w.timezone ?? "Asia/Kolkata";

/** One budget for every task write per wedding per day. */
export const taskWriteBudget = (weddingId: string) => ({ key: `tasks:write:wedding:${weddingId}`, limit: 500, windowSeconds: 86_400 });
/** Assignment emails per wedding per day; past it the task is still assigned, without an email. */
const taskEmailBudget = (weddingId: string) => ({ key: `tasks:email:wedding:${weddingId}`, limit: 50, windowSeconds: 86_400 });

/** Names of everyone in the wedding and its events, to label tasks. */
async function contextFor(weddingId: Types.ObjectId | string, timeZone: string): Promise<TaskContext & { order: { id: string; name: string }[] }> {
  const [memberships, events] = await Promise.all([
    WorkspaceMember.find({ weddingId }, { userId: 1, role: 1, partnerRole: 1 }).sort({ joinedAt: 1 }).lean(),
    WeddingEvent.find({ weddingId }, { name: 1 }).sort({ startAt: 1, _id: 1 }).lean(),
  ]);
  const users = await User.find({ _id: { $in: memberships.map((m) => m.userId) } }, { name: 1 }).lean();
  const byUser = new Map(users.map((u) => [String(u._id), u.name]));
  // Admins first (bride, then groom), then members in the order they joined.
  const rank = (m: (typeof memberships)[number]) => (m.role === "owner" ? (m.partnerRole === "bride" ? 0 : 1) : 2);
  const order = [...memberships]
    .sort((a, b) => rank(a) - rank(b))
    .flatMap((m) => (byUser.has(String(m.userId)) ? [{ id: String(m.userId), name: byUser.get(String(m.userId))! }] : []));
  return {
    today: todayIn(timeZone),
    timeZone,
    people: new Map(order.map((p) => [p.id, { name: p.name }])),
    events: new Map(events.map((e) => [String(e._id), { name: e.name }])),
    order,
  };
}

/** Board order: overdue and soonest first, no deadline last; Completed newest first. */
function boardOrder(a: PublicTask, b: PublicTask, docs: Map<string, TaskDoc>): number {
  if (a.status === "completed" && b.status === "completed") {
    return (docs.get(b.id)?.completedAt?.getTime() ?? 0) - (docs.get(a.id)?.completedAt?.getTime() ?? 0);
  }
  const da = a.deadline ?? "9999-12-31";
  const db = b.deadline ?? "9999-12-31";
  return da < db ? -1 : da > db ? 1 : (docs.get(a.id)?.createdAt?.getTime() ?? 0) - (docs.get(b.id)?.createdAt?.getTime() ?? 0);
}

/** Every task of the wedding (the board), the header counts, and the filter choices. */
export async function tasksOf(weddingId: Types.ObjectId | string, timeZone: string) {
  await connectDb();
  const [ctx, docs] = await Promise.all([
    contextFor(weddingId, timeZone),
    Task.find({ weddingId }, { history: 0 }).limit(MAX_TASKS).lean().then((d) => d as unknown as TaskDoc[]),
  ]);
  const byId = new Map(docs.map((d) => [String(d._id), d]));
  const tasks = docs.map((d) => toPublicTask(d, ctx)).sort((a, b) => boardOrder(a, b, byId));
  const count = (s: TaskStatus) => tasks.filter((t) => t.status === s).length;
  return {
    tasks,
    summary: {
      total: tasks.length,
      done: count("completed"),
      overdue: tasks.filter((t) => t.display.overdue).length,
      byStatus: { pending: count("pending"), in_progress: count("in_progress"), delayed: count("delayed"), completed: count("completed") },
    },
    options: {
      events: [...ctx.events].map(([id, e]) => ({ id, name: e.name })),
      people: ctx.order,
    },
  };
}

/** One task with its history, or null (malformed id, another wedding's task). */
export async function taskOf(weddingId: Types.ObjectId | string, taskId: string, timeZone: string): Promise<PublicTask | null> {
  if (!isValidObjectId(taskId)) return null;
  await connectDb();
  const [ctx, doc] = await Promise.all([
    contextFor(weddingId, timeZone),
    Task.findOne({ _id: taskId, weddingId }).lean().then((d) => d as TaskDoc | null),
  ]);
  return doc ? toPublicTask(doc, ctx, true) : null;
}

/** The overview's "Needs attention": open tasks with a deadline, overdue first, then soonest. */
export async function attentionOf(weddingId: Types.ObjectId | string, timeZone: string, limit = 5) {
  await connectDb();
  const [ctx, docs, open] = await Promise.all([
    contextFor(weddingId, timeZone),
    Task.find({ weddingId, status: { $ne: "completed" }, deadline: { $exists: true, $ne: null } }, { history: 0 })
      .sort({ deadline: 1, _id: 1 })
      .limit(limit)
      .lean().then((d) => d as unknown as TaskDoc[]),
    Task.countDocuments({ weddingId, status: { $ne: "completed" } }),
  ]);
  return { tasks: docs.map((d) => toPublicTask(d, ctx)), open };
}

/** One event's tasks (the event page's Tasks tab): open ones first. */
export async function eventTasksOf(weddingId: Types.ObjectId | string, eventId: string, timeZone: string) {
  if (!isValidObjectId(eventId)) return { tasks: [] };
  await connectDb();
  const [ctx, docs] = await Promise.all([
    contextFor(weddingId, timeZone),
    Task.find({ weddingId, eventId }, { history: 0 }).lean().then((d) => d as unknown as TaskDoc[]),
  ]);
  const byId = new Map(docs.map((d) => [String(d._id), d]));
  const tasks = docs
    .map((d) => toPublicTask(d, ctx))
    .sort((a, b) => Number(a.status === "completed") - Number(b.status === "completed") || boardOrder(a, b, byId));
  return { tasks };
}

type FieldProblem = { field: string; message: string };

/** A new or changed deadline must be today or later, and within 5 years. */
function checkDeadline(day: string, timeZone: string): FieldProblem | null {
  const today = todayIn(timeZone);
  if (day < today) return { field: "deadline", message: "Pick today or a later date" };
  if (day > addYears(today, MAX_YEARS_AHEAD)) return { field: "deadline", message: `Pick a date within ${MAX_YEARS_AHEAD} years` };
  return null;
}

async function checkLinks(weddingId: Types.ObjectId, input: { eventId?: string | null; assigneeId?: string | null }): Promise<FieldProblem | null> {
  if (input.eventId && !(await WeddingEvent.exists({ _id: input.eventId, weddingId }))) {
    return { field: "eventId", message: "That event isn't in this wedding any more" };
  }
  if (input.assigneeId && !(await WorkspaceMember.exists({ weddingId, userId: input.assigneeId }))) {
    return { field: "assigneeId", message: "That person isn't in this wedding" };
  }
  return null;
}

async function log(session: ClientSession, weddingId: Types.ObjectId, actor: PublicUser, action: string, task: { _id: Types.ObjectId; title: string }, summary: string, meta?: Record<string, unknown>) {
  await ActivityLog.create(
    [
      {
        weddingId,
        actor: { kind: "user", userId: actor.id, name: actor.name },
        module: "tasks",
        action,
        target: { kind: "task", id: task._id, label: task.title },
        summary,
        ...(meta ? { meta } : {}),
      },
    ],
    { session },
  );
}

const coupleOf = (w: WeddingRef) =>
  (w.partners ?? [])
    .slice()
    .sort((a) => (a.role === "bride" ? -1 : 1))
    .map((p) => p.name.split(/\s+/)[0])
    .join(" & ");

/** Emails the new assignee, unless they assigned themselves. Never throws; returns whether it went out. */
async function emailAssignee(wedding: WeddingRef, actor: PublicUser, task: { _id: Types.ObjectId; title: string; deadline?: Date | null; eventId?: unknown }, assigneeId: string) {
  if (assigneeId === actor.id) return undefined;
  try {
    const assignee = await User.findById(assigneeId, { name: 1, email: 1 }).lean();
    if (!assignee) return false;
    if (await hitAll([taskEmailBudget(String(wedding._id))])) return false;
    const message = taskAssignedEmail({
      assigneeName: assignee.name.split(/\s+/)[0],
      actorName: actor.name,
      couple: coupleOf(wedding),
      title: task.title,
      due: task.deadline ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "UTC" }).format(task.deadline) : null,
      link: `${appUrl()}${taskRoute(String(task._id))}`,
    });
    const { sent } = await sendEmail({
      type: "task_assigned",
      to: assignee.email,
      userId: assignee._id,
      weddingId: wedding._id,
      taskId: task._id,
      ...message,
    });
    return sent;
  } catch (err) {
    console.error("[tasks] assignment email failed", err);
    return false;
  }
}

export type CreateTaskResult =
  | { status: "created"; task: PublicTask; emailSent?: boolean }
  | { status: "too_many" }
  | { status: "invalid"; problem: FieldProblem };

export async function createTask(wedding: WeddingRef, user: PublicUser, input: CreateTaskInput): Promise<CreateTaskResult> {
  await connectDb();
  const timeZone = zoneOf(wedding);
  const problem = (input.deadline ? checkDeadline(input.deadline, timeZone) : null) ?? (await checkLinks(wedding._id, input));
  if (problem) return { status: "invalid", problem };
  // A simple count: two simultaneous creates at 499 could make 501, which the board still shows.
  if ((await Task.countDocuments({ weddingId: wedding._id })) >= MAX_TASKS) return { status: "too_many" };
  // Read before saving: after the commit only the email runs, and it never throws, so a saved
  // task is never answered with an error (which would invite a retry and a duplicate).
  const ctx = await contextFor(wedding._id, timeZone);

  const now = new Date();
  const history: { at: Date; by: string; byName: string; field: "created" | "assignee"; to?: string }[] = [
    { at: now, by: user.id, byName: user.name, field: "created" },
  ];
  if (input.assigneeId) history.push({ at: now, by: user.id, byName: user.name, field: "assignee", to: input.assigneeId });
  const doc = await inTransaction(async (session) => {
    const [created] = await Task.create(
      [
        {
          weddingId: wedding._id,
          eventId: input.eventId ?? undefined,
          title: input.title,
          description: input.description,
          assigneeId: input.assigneeId ?? undefined,
          priority: input.priority,
          status: input.status,
          deadline: input.deadline ? parseDay(input.deadline) : undefined,
          completedAt: input.status === "completed" ? now : undefined,
          createdBy: user.id,
          updatedBy: user.id,
          history,
        },
      ],
      { session },
    );
    await log(session, wedding._id, user, "created", created, `${user.name} added the task "${created.title}"`);
    if (input.assigneeId) {
      const name = ctx.people.get(input.assigneeId)?.name ?? "someone";
      await log(session, wedding._id, user, "assigned", created, `${user.name} assigned "${created.title}" to ${name}`, { assigneeId: input.assigneeId });
    }
    return created;
  });
  const emailSent = input.assigneeId ? await emailAssignee(wedding, user, doc, input.assigneeId) : undefined;
  return { status: "created", task: toPublicTask(doc.toObject() as TaskDoc, ctx, true), emailSent };
}

export type UpdateTaskResult =
  | { status: "updated"; task: PublicTask; emailSent?: boolean }
  | { status: "not_found" }
  | { status: "conflict" }
  | { status: "forbidden" }
  | { status: "invalid"; problem: FieldProblem };

/**
 * Applies an edit made from `input.version`; refused with "conflict" when the task changed since.
 * Changing the assignee needs `canAssign` (admins). An edit that changes nothing writes nothing.
 */
export async function updateTask(wedding: WeddingRef, user: PublicUser, taskId: string, input: UpdateTaskInput, canAssign: boolean): Promise<UpdateTaskResult> {
  if (!isValidObjectId(taskId)) return { status: "not_found" };
  await connectDb();
  const timeZone = zoneOf(wedding);
  const current = (await Task.findOne({ _id: taskId, weddingId: wedding._id }).lean()) as TaskDoc | null;
  if (!current) return { status: "not_found" };
  const version = new Date(input.version);
  if (Number.isNaN(version.getTime()) || current.updatedAt?.getTime() !== version.getTime()) return { status: "conflict" };

  const set: Record<string, unknown> = {};
  const unset: Record<string, 1> = {};
  const history: { at: Date; by: string; byName: string; field: "status" | "assignee"; from?: string; to?: string }[] = [];
  const now = new Date();
  const was = { eventId: current.eventId ? String(current.eventId) : null, assigneeId: current.assigneeId ? String(current.assigneeId) : null };

  if (input.title !== undefined && input.title !== current.title) set.title = input.title;
  if (input.description !== undefined && input.description !== (current.description ?? "")) set.description = input.description;
  if (input.priority !== undefined && input.priority !== current.priority) set.priority = input.priority;

  if (input.eventId !== undefined && input.eventId !== was.eventId) {
    if (input.eventId) set.eventId = input.eventId;
    else unset.eventId = 1;
  }
  if (input.assigneeId !== undefined && input.assigneeId !== was.assigneeId) {
    if (!canAssign) return { status: "forbidden" };
    if (input.assigneeId) set.assigneeId = input.assigneeId;
    else unset.assigneeId = 1;
    history.push({ at: now, by: user.id, byName: user.name, field: "assignee", from: was.assigneeId ?? undefined, to: input.assigneeId ?? undefined });
  }
  if (input.deadline !== undefined) {
    const before = current.deadline ? current.deadline.toISOString().slice(0, 10) : null;
    if (input.deadline !== before) {
      if (input.deadline) {
        const problem = checkDeadline(input.deadline, timeZone);
        if (problem) return { status: "invalid", problem };
        set.deadline = parseDay(input.deadline);
      } else unset.deadline = 1;
    }
  }
  if (input.status !== undefined && input.status !== current.status) {
    set.status = input.status;
    if (input.status === "completed") set.completedAt = now;
    else unset.completedAt = 1;
    history.push({ at: now, by: user.id, byName: user.name, field: "status", from: current.status, to: input.status });
  }

  const linkProblem = await checkLinks(wedding._id, {
    eventId: "eventId" in set ? (set.eventId as string) : undefined,
    assigneeId: "assigneeId" in set ? (set.assigneeId as string) : undefined,
  });
  if (linkProblem) return { status: "invalid", problem: linkProblem };

  const ctx = await contextFor(wedding._id, timeZone);
  if (!Object.keys(set).length && !Object.keys(unset).length) return { status: "updated", task: toPublicTask(current, ctx, true) };
  set.updatedBy = user.id;

  const result = await inTransaction(async (session) => {
    const doc = (await Task.findOneAndUpdate(
      { _id: current._id, weddingId: wedding._id, updatedAt: current.updatedAt },
      {
        $set: set,
        ...(Object.keys(unset).length ? { $unset: unset } : {}),
        ...(history.length ? { $push: { history: { $each: history, $slice: -TASK_HISTORY_MAX } } } : {}),
      },
      { returnDocument: "after", runValidators: true, session },
    ).lean()) as TaskDoc | null;
    if (!doc) {
      const exists = await Task.exists({ _id: current._id, weddingId: wedding._id }).session(session);
      return exists ? ("conflict" as const) : ("not_found" as const);
    }
    const statusChange = history.find((h) => h.field === "status");
    const assignChange = history.find((h) => h.field === "assignee");
    const fields = [...Object.keys(set), ...Object.keys(unset)].filter((f) => f !== "updatedBy");
    if (fields.some((f) => f !== "assigneeId")) {
      const summary = statusChange
        ? `${user.name} moved "${doc.title}" to ${STATUS_LABEL[statusChange.to as TaskStatus]}`
        : `${user.name} updated the task "${doc.title}"`;
      await log(session, wedding._id, user, "updated", doc, summary, { fields });
    }
    if (assignChange) {
      const summary = assignChange.to
        ? `${user.name} assigned "${doc.title}" to ${ctx.people.get(assignChange.to)?.name ?? "someone"}`
        : `${user.name} unassigned "${doc.title}"`;
      await log(session, wedding._id, user, "assigned", doc, summary, { assigneeId: assignChange.to ?? null });
    }
    return doc;
  });
  if (result === "conflict" || result === "not_found") return { status: result };
  const emailSent = typeof set.assigneeId === "string" ? await emailAssignee(wedding, user, result, set.assigneeId) : undefined;
  return { status: "updated", task: toPublicTask(result, ctx, true), emailSent };
}

/** Deletes a task of this wedding. Returns false when there is no such task. */
export async function deleteTask(wedding: WeddingRef, user: PublicUser, taskId: string): Promise<boolean> {
  if (!isValidObjectId(taskId)) return false;
  await connectDb();
  return inTransaction(async (session) => {
    const doc = (await Task.findOneAndDelete({ _id: taskId, weddingId: wedding._id }, { session }).lean()) as TaskDoc | null;
    if (!doc) return false;
    await log(session, wedding._id, user, "deleted", doc, `${user.name} deleted the task "${doc.title}"`);
    return true;
  });
}
