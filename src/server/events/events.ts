import "server-only";
import { isValidObjectId, type ClientSession, type Types } from "mongoose";
import { inTransaction } from "../db/transaction";
import { MAX_EVENTS, sortSchedule } from "@/lib/eventRules";
import { MAX_YEARS_AHEAD, addYears } from "@/lib/weddingRules";
import type { PublicUser } from "../auth/session";
import { connectDb } from "../db/connect";
import { ActivityLog } from "../models/ActivityLog";
import { WeddingEvent, type EventDoc } from "../models/Event";
import { Task } from "../models/Task";
import { uninviteEvent } from "../guests/cascade";
import { BudgetAllocation } from "../models/BudgetAllocation";
import { Expense } from "../models/Expense";
import { Wedding } from "../models/Wedding";
import { todayIn } from "../weddings/dates";
import type { CreateEventInput, UpdateEventInput } from "./schemas";
import { toPublicEvent, type PublicEvent } from "./present";
import { nextDay, utcToZoned, zonedToUtc, zoneLabel } from "./time";

type WeddingRef = { _id: Types.ObjectId; timezone?: string | null };
const zoneOf = (w: WeddingRef) => w.timezone ?? "Asia/Kolkata";

/** One budget for every event write (create, edit, delete) per wedding per day. */
export const eventWriteBudget = (weddingId: string) => ({
  key: `events:write:wedding:${weddingId}`,
  limit: 200,
  windowSeconds: 86_400,
});

export interface EventsSummary {
  count: number;
  /** "India Standard Time": the zone every event time is in. */
  zone: string;
  /** Distinct calendar days with at least one event. */
  days: number;
  firstDate: string | null;
  lastDate: string | null;
}

/** All of a wedding's events in time order (the master timeline), with the header counts. */
export async function eventsOf(weddingId: Types.ObjectId | string, timeZone: string) {
  await connectDb();
  const docs = (await WeddingEvent.find({ weddingId }).sort({ startAt: 1, _id: 1 }).lean()) as EventDoc[];
  const events = docs.map((d) => toPublicEvent(d, timeZone));
  const days = [...new Set(events.map((e) => e.date))];
  const summary: EventsSummary = {
    count: events.length,
    zone: zoneLabel(timeZone),
    days: days.length,
    firstDate: days[0] ?? null,
    lastDate: days[days.length - 1] ?? null,
  };
  return { events, summary };
}

/** Events that haven't finished yet, soonest first (the overview's "Upcoming events"). */
export async function upcomingEventsOf(weddingId: Types.ObjectId | string, timeZone: string, limit = 5) {
  await connectDb();
  const docs = (await WeddingEvent.find({ weddingId, endAt: { $gt: new Date() } })
    .sort({ startAt: 1, _id: 1 })
    .limit(limit)
    .lean()) as EventDoc[];
  const total = await WeddingEvent.countDocuments({ weddingId });
  return { events: docs.map((d) => toPublicEvent(d, timeZone)), total };
}

/** One event of this wedding, or null (also for a malformed id or another wedding's event). */
export async function eventOf(weddingId: Types.ObjectId | string, eventId: string, timeZone: string): Promise<PublicEvent | null> {
  if (!isValidObjectId(eventId)) return null;
  await connectDb();
  const doc = (await WeddingEvent.findOne({ _id: eventId, weddingId }).lean()) as EventDoc | null;
  return doc ? toPublicEvent(doc, timeZone) : null;
}

type Timing = { date: string; startTime: string; endTime: string };
type FieldProblem = { field: string; message: string };

/**
 * Turns a day and two times into UTC instants. An end time before the start means the event
 * runs past midnight. A new or moved date must be today or later and within 5 years.
 */
function resolveTiming(t: Timing, timeZone: string, previousDate: string | null): { startAt: Date; endAt: Date } | FieldProblem {
  if (t.startTime === t.endTime) return { field: "endTime", message: "End time must be different from the start" };
  if (t.date !== previousDate) {
    const today = todayIn(timeZone);
    if (t.date < today) return { field: "date", message: "Pick today or a later date" };
    if (t.date > addYears(today, MAX_YEARS_AHEAD)) {
      return { field: "date", message: `Pick a date within ${MAX_YEARS_AHEAD} years` };
    }
  }
  const startAt = zonedToUtc(t.date, t.startTime, timeZone);
  const endDay = t.endTime < t.startTime ? nextDay(t.date) : t.date;
  return { startAt, endAt: zonedToUtc(endDay, t.endTime, timeZone) };
}

const isProblem = (x: object): x is FieldProblem => "field" in x;

async function log(
  session: ClientSession,
  weddingId: Types.ObjectId,
  actor: PublicUser,
  action: "created" | "updated" | "deleted",
  event: { _id: Types.ObjectId; name: string },
  summary: string,
  meta?: Record<string, unknown>,
) {
  await ActivityLog.create(
    [
      {
        weddingId,
        actor: { kind: "user", userId: actor.id, name: actor.name },
        module: "events",
        action,
        target: { kind: "event", id: event._id, label: event.name },
        summary,
        ...(meta ? { meta } : {}),
      },
    ],
    { session },
  );
}

export type CreateResult =
  | { status: "created"; event: PublicEvent }
  | { status: "too_many" }
  | { status: "invalid"; problem: FieldProblem };

export async function createEvent(wedding: WeddingRef, user: PublicUser, input: CreateEventInput): Promise<CreateResult> {
  await connectDb();
  const timeZone = zoneOf(wedding);
  const timing = resolveTiming(input, timeZone, null);
  if (isProblem(timing)) return { status: "invalid", problem: timing };

  return inTransaction(async (session) => {
    // The wedding's counter goes up only while it is under the limit, so two simultaneous
    // creates at 29 events can't both succeed.
    const slot = await Wedding.updateOne(
      { _id: wedding._id, $or: [{ eventCount: { $lt: MAX_EVENTS } }, { eventCount: { $exists: false } }] },
      { $inc: { eventCount: 1 } },
      { session },
    );
    if (slot.modifiedCount !== 1) return { status: "too_many" } as const;

    const [doc] = await WeddingEvent.create(
      [
        {
          weddingId: wedding._id,
          name: input.name,
          description: input.description,
          startAt: timing.startAt,
          endAt: timing.endAt,
          venue: input.venue,
          schedule: [],
          createdBy: user.id,
          updatedBy: user.id,
        },
      ],
      { session },
    );
    await log(session, wedding._id, user, "created", doc, `${user.name} added ${doc.name}`);
    return { status: "created", event: toPublicEvent(doc.toObject() as EventDoc, timeZone) } as const;
  });
}

export type UpdateResult =
  | { status: "updated"; event: PublicEvent }
  | { status: "not_found" }
  | { status: "conflict" }
  | { status: "invalid"; problem: FieldProblem };

const sameRows = (a: { time: string; title: string }[], b: { time: string; title: string }[]) =>
  a.length === b.length && a.every((r, i) => r.time === b[i].time && r.title === b[i].title);

/**
 * Applies an edit made from `input.version`. Refused with "conflict" when the event changed since,
 * so nobody silently overwrites someone else's save. An edit that changes nothing writes nothing
 * (and keeps the version, so other people's open forms stay valid).
 */
export async function updateEvent(
  wedding: WeddingRef,
  user: PublicUser,
  eventId: string,
  input: UpdateEventInput,
): Promise<UpdateResult> {
  if (!isValidObjectId(eventId)) return { status: "not_found" };
  await connectDb();
  const timeZone = zoneOf(wedding);
  const current = (await WeddingEvent.findOne({ _id: eventId, weddingId: wedding._id }).lean()) as EventDoc | null;
  if (!current) return { status: "not_found" };

  const version = new Date(input.version);
  if (Number.isNaN(version.getTime()) || current.updatedAt?.getTime() !== version.getTime()) return { status: "conflict" };

  const was = { start: utcToZoned(current.startAt, timeZone), end: utcToZoned(current.endAt, timeZone) };
  const set: Record<string, unknown> = {};
  const changed: string[] = [];

  if (input.name !== undefined && input.name !== current.name) {
    set.name = input.name;
    changed.push("name");
  }
  if (input.description !== undefined && input.description !== (current.description ?? "")) {
    set.description = input.description;
    changed.push("description");
  }
  if (input.venue?.name !== undefined && input.venue.name !== (current.venue?.name ?? "")) {
    set["venue.name"] = input.venue.name;
    changed.push("place");
  }
  if (input.venue?.address !== undefined && input.venue.address !== (current.venue?.address ?? "")) {
    set["venue.address"] = input.venue.address;
    if (!changed.includes("place")) changed.push("place");
  }

  const timing: Timing = {
    date: input.date ?? was.start.day,
    startTime: input.startTime ?? was.start.time,
    endTime: input.endTime ?? was.end.time,
  };
  if (input.date !== undefined || input.startTime !== undefined || input.endTime !== undefined) {
    const resolved = resolveTiming(timing, timeZone, was.start.day);
    if (isProblem(resolved)) return { status: "invalid", problem: resolved };
    if (resolved.startAt.getTime() !== current.startAt.getTime() || resolved.endAt.getTime() !== current.endAt.getTime()) {
      set.startAt = resolved.startAt;
      set.endAt = resolved.endAt;
      changed.push("time");
    }
  }
  if (input.schedule !== undefined) {
    const next = sortSchedule(input.schedule, timing.startTime, timing.endTime);
    const before = (current.schedule ?? []).map((r) => ({ time: r.time, title: r.title }));
    if (!sameRows(next, sortSchedule(before, timing.startTime, timing.endTime))) {
      set.schedule = next;
      changed.push("schedule");
    }
  }

  if (!changed.length) return { status: "updated", event: toPublicEvent(current, timeZone) };
  set.updatedBy = user.id;

  return inTransaction(async (session) => {
    // Matching on updatedAt makes the check and the write one step: a save that landed in between wins.
    const doc = (await WeddingEvent.findOneAndUpdate(
      { _id: current._id, weddingId: wedding._id, updatedAt: current.updatedAt },
      { $set: set },
      { returnDocument: "after", runValidators: true, session },
    ).lean()) as EventDoc | null;
    if (!doc) {
      const exists = await WeddingEvent.exists({ _id: current._id, weddingId: wedding._id }).session(session);
      return exists ? ({ status: "conflict" } as const) : ({ status: "not_found" } as const);
    }
    const what = changed.length === 1 && changed[0] === "schedule" ? `the ${doc.name} schedule` : doc.name;
    await log(session, wedding._id, user, "updated", doc, `${user.name} updated ${what}`, { fields: changed });
    return { status: "updated", event: toPublicEvent(doc, timeZone) } as const;
  });
}

/** Deletes an event of this wedding. Returns false when there is no such event. */
export async function deleteEvent(wedding: WeddingRef, user: PublicUser, eventId: string): Promise<boolean> {
  if (!isValidObjectId(eventId)) return false;
  await connectDb();
  return inTransaction(async (session) => {
    const doc = (await WeddingEvent.findOneAndDelete({ _id: eventId, weddingId: wedding._id }, { session }).lean()) as EventDoc | null;
    if (!doc) return false;
    await Wedding.updateOne({ _id: wedding._id, eventCount: { $gt: 0 } }, { $inc: { eventCount: -1 } }, { session });
    // Its tasks stay, without an event. Households stop being invited to it and their answers for
    // it go, so every headcount stays right. With Budget, Vendors and the gallery this also unlinks
    // those, and "event cancelled" emails go out after the commit (Database design 12.2 #4).
    await Task.updateMany({ weddingId: wedding._id, eventId: doc._id }, { $unset: { eventId: 1 } }, { session });
    await uninviteEvent(session, wedding._id, doc._id);
    // Budget lines for it stay, as "across all events", so no money disappears from the totals.
    await BudgetAllocation.updateMany({ weddingId: wedding._id, eventId: doc._id }, { $unset: { eventId: 1 } }, { session });
    await Expense.updateMany({ weddingId: wedding._id, eventId: doc._id }, { $unset: { eventId: 1 } }, { session });
    await log(session, wedding._id, user, "deleted", doc, `${user.name} deleted ${doc.name}`);
    return true;
  });
}
