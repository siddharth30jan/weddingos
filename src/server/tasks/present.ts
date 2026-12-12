import "server-only";
import { STATUS_LABEL, type TaskPriority, type TaskStatus } from "@/lib/taskRules";
import type { TaskDoc } from "../models/Task";
import { formatDay } from "../weddings/dates";
import { utcToZoned } from "../events/time";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_MS = 86_400_000;

/** "2027-02-20" → "20 Feb", with the year when it isn't this year's. */
function dayShort(day: string, today: string): string {
  const [y, m, d] = day.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]}${day.slice(0, 4) === today.slice(0, 4) ? "" : ` ${y}`}`;
}

const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);

export interface TaskContext {
  /** Today in the wedding's time zone, "YYYY-MM-DD". */
  today: string;
  timeZone: string;
  people: Map<string, { name: string }>;
  events: Map<string, { name: string }>;
}

export type DueTone = "overdue" | "today" | "soon" | "normal" | "none" | "done";

/** The due line on a card: "2 days overdue", "Due today", "Due 20 Dec", "Done 4 Dec". */
function due(t: TaskDoc, ctx: TaskContext): { label: string; tone: DueTone; overdue: boolean; daysLeft: number | null } {
  if (t.status === "completed") {
    const doneDay = t.completedAt ? utcToZoned(t.completedAt, ctx.timeZone).day : null;
    return { label: doneDay ? `Done ${dayShort(doneDay, ctx.today)}` : "Done", tone: "done", overdue: false, daysLeft: null };
  }
  if (!t.deadline) return { label: "No deadline", tone: "none", overdue: false, daysLeft: null };
  const day = formatDay(t.deadline);
  const left = daysBetween(ctx.today, day);
  if (left < 0) return { label: `${-left} ${left === -1 ? "day" : "days"} overdue`, tone: "overdue", overdue: true, daysLeft: left };
  if (left === 0) return { label: "Due today", tone: "today", overdue: false, daysLeft: 0 };
  if (left === 1) return { label: "Due tomorrow", tone: "soon", overdue: false, daysLeft: 1 };
  return { label: `Due ${dayShort(day, ctx.today)}`, tone: left <= 7 ? "soon" : "normal", overdue: false, daysLeft: left };
}

function when(at: Date, ctx: TaskContext): string {
  const z = utcToZoned(at, ctx.timeZone);
  const h = Number(z.time.slice(0, 2));
  return `${dayShort(z.day, ctx.today)}, ${h % 12 === 0 ? 12 : h % 12}:${z.time.slice(3)} ${h < 12 ? "AM" : "PM"}`;
}

function historyLine(h: TaskDoc["history"][number], ctx: TaskContext): string {
  const name = (id?: string | null) => (id ? (ctx.people.get(id)?.name ?? "a former member") : "");
  if (h.field === "created") return `${h.byName} added it`;
  if (h.field === "status") return `${h.byName} moved it to ${STATUS_LABEL[h.to as TaskStatus] ?? h.to}`;
  return h.to ? `${h.byName} assigned it to ${name(h.to)}` : `${h.byName} unassigned it`;
}

/** The API shape of a task. Every label is worked out here, so the browser does no date maths. */
export function toPublicTask(t: TaskDoc, ctx: TaskContext, withHistory = false) {
  const assigneeId = t.assigneeId ? String(t.assigneeId) : null;
  const assignee = assigneeId ? ctx.people.get(assigneeId) : undefined;
  const eventId = t.eventId ? String(t.eventId) : null;
  const event = eventId ? ctx.events.get(eventId) : undefined;
  const d = due(t, ctx);
  return {
    id: String(t._id),
    title: t.title,
    description: t.description ?? "",
    status: t.status as TaskStatus,
    priority: t.priority as TaskPriority,
    deadline: t.deadline ? formatDay(t.deadline) : null,
    event: eventId && event ? { id: eventId, name: event.name } : null,
    // Someone who has left the wedding shows as unassigned.
    assignee: assigneeId && assignee ? { id: assigneeId, name: assignee.name } : null,
    version: t.updatedAt ? new Date(t.updatedAt).toISOString() : "",
    display: { due: d.label, dueTone: d.tone, overdue: d.overdue },
    ...(withHistory
      ? {
          history: [...(t.history ?? [])]
            .reverse()
            .map((h, i) => ({ id: String(i), text: historyLine(h, ctx), when: when(h.at, ctx) })),
        }
      : {}),
  };
}

export type PublicTask = ReturnType<typeof toPublicTask>;
