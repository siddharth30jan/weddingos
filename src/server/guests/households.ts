import "server-only";
import { isValidObjectId, Types, type ClientSession } from "mongoose";
import {
  HOUSEHOLD_PAGE_SIZE,
  MAX_GUESTS_PER_HOUSEHOLD,
  MAX_HOUSEHOLDS,
  RSVP_LABEL,
  rsvpStatusOf,
  type AttendanceStatus,
  type RsvpStatus,
} from "@/lib/guestRules";
import type { PublicUser } from "../auth/session";
import { inTransaction } from "../db/transaction";
import { connectDb } from "../db/connect";
import { utcToZoned, timeLabel } from "../events/time";
import { ActivityLog } from "../models/ActivityLog";
import { WeddingEvent } from "../models/Event";
import { Guest, type GuestDoc } from "../models/Guest";
import { Household, type HouseholdDoc } from "../models/Household";
import { Wedding } from "../models/Wedding";
import { formatDay, todayIn } from "../weddings/dates";
import { sendInvitation, type InvitationSendResult } from "./invite";
import { decryptToken, invitationUrl, issueLink } from "./link";
import { dayMonth, toHouseholdDetail, toHouseholdRow, type EventInfo, type HouseholdDetail } from "./present";
import type { AddGuestInput, CreateHouseholdInput, ListQuery, UpdateGuestInput, UpdateHouseholdInput } from "./schemas";

export type WeddingRef = { _id: Types.ObjectId; timezone?: string | null; rsvp?: { deadline?: Date | null } | null };
const zoneOf = (w: WeddingRef) => w.timezone ?? "Asia/Kolkata";

/** One budget for every guest-list write per wedding per day (the couple's side). */
export const guestWriteBudget = (weddingId: string) => ({ key: `guests:write:wedding:${weddingId}`, limit: 3000, windowSeconds: 86_400 });

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** The wedding's events in time order, with the labels guests see ("Fri 12 Feb · 7:00 PM"). */
export async function eventsOf(weddingId: Types.ObjectId | string, timeZone: string): Promise<EventInfo[]> {
  const docs = await WeddingEvent.find({ weddingId }, { name: 1, startAt: 1, venue: 1 }).sort({ startAt: 1, _id: 1 }).lean();
  return docs.map((e) => {
    const start = utcToZoned(e.startAt, timeZone);
    const d = new Date(`${start.day}T00:00:00Z`);
    return {
      id: String(e._id),
      name: e.name,
      when: `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} · ${timeLabel(start.time)}`,
      venue: [e.venue?.name, e.venue?.address].filter(Boolean).join(", "),
      startAt: e.startAt,
    };
  });
}

/**
 * Whether a household may still change its own RSVP: there is no deadline, the deadline (a day in
 * the wedding's time zone, inclusive) hasn't passed, or the couple reopened it for them.
 */
export function rsvpOpen(wedding: WeddingRef, household: Pick<HouseholdDoc, "rsvp">): boolean {
  const deadline = wedding.rsvp?.deadline;
  if (!deadline || household.rsvp?.reopenedAt) return true;
  return todayIn(zoneOf(wedding)) <= formatDay(deadline);
}

async function log(
  session: ClientSession,
  weddingId: Types.ObjectId,
  actor: { kind: "user"; user: PublicUser } | { kind: "guest"; name: string },
  action: string,
  household: { _id: Types.ObjectId; displayName: string },
  summary: string,
  meta?: Record<string, unknown>,
) {
  await ActivityLog.create(
    [
      {
        weddingId,
        actor: actor.kind === "user" ? { kind: "user", userId: actor.user.id, name: actor.user.name } : { kind: "guest", name: actor.name },
        module: "guests",
        action,
        target: { kind: "household", id: household._id, label: household.displayName },
        summary,
        ...(meta ? { meta } : {}),
      },
    ],
    { session },
  );
}
export { log as logGuestActivity };

/** Sets the household's RSVP state from its guests, after any change to them. */
export async function syncRsvpStatus(session: ClientSession, household: HouseholdDoc): Promise<HouseholdDoc> {
  const guests = (await Guest.find({ householdId: household._id }, { attendance: 1 }).session(session).lean()) as unknown as GuestDoc[];
  const status = rsvpStatusOf(guests.map((g) => ({ attendance: g.attendance.map((a) => ({ status: a.status as AttendanceStatus })) })));
  if (status === household.rsvp?.status) return household;
  const set: Record<string, unknown> = { "rsvp.status": status };
  return (await Household.findOneAndUpdate({ _id: household._id }, { $set: set }, { returnDocument: "after", session }).lean()) as unknown as HouseholdDoc;
}

/** Totals for the guest list header (PRD 9.4): every count is per event and from the database. */
export async function summaryOf(weddingId: Types.ObjectId | string, events: EventInfo[]) {
  const wid = new Types.ObjectId(String(weddingId));
  const [byStatus, perEvent, guests] = await Promise.all([
    Household.aggregate<{ _id: RsvpStatus; n: number }>([{ $match: { weddingId: wid } }, { $group: { _id: "$rsvp.status", n: { $sum: 1 } } }]),
    Guest.aggregate<{ _id: { e: Types.ObjectId; s: AttendanceStatus }; n: number }>([
      { $match: { weddingId: wid } },
      { $unwind: "$attendance" },
      { $group: { _id: { e: "$attendance.eventId", s: "$attendance.status" }, n: { $sum: 1 } } },
    ]),
    Guest.aggregate<{ total: number; attending: number }>([
      { $match: { weddingId: wid } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          attending: { $sum: { $cond: [{ $in: ["attending", { $ifNull: ["$attendance.status", []] }] }, 1, 0] } },
        },
      },
    ]),
  ]);
  const status = (s: RsvpStatus) => byStatus.find((b) => b._id === s)?.n ?? 0;
  const count = (eventId: string, s: AttendanceStatus) => perEvent.find((p) => String(p._id.e) === eventId && p._id.s === s)?.n ?? 0;
  return {
    households: byStatus.reduce((sum, b) => sum + b.n, 0),
    byStatus: { not_responded: status("not_responded"), responded: status("responded"), declined: status("declined") },
    guests: guests[0]?.total ?? 0,
    /** People attending at least one event. */
    attending: guests[0]?.attending ?? 0,
    events: events.map((e) => {
      const attending = count(e.id, "attending");
      const notAttending = count(e.id, "not_attending");
      const pending = count(e.id, "pending");
      return { id: e.id, name: e.name, invited: attending + notAttending + pending, attending, notAttending, pending };
    }),
  };
}

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The guest list: one page of households (filtered), the header totals and the events. */
export async function listHouseholds(wedding: WeddingRef, query: ListQuery) {
  await connectDb();
  const events = await eventsOf(wedding._id, zoneOf(wedding));
  const filter: Record<string, unknown> = { weddingId: wedding._id };
  if (query.rsvpStatus) filter["rsvp.status"] = query.rsvpStatus;
  if (query.eventId) filter.invitedEventIds = new Types.ObjectId(query.eventId);
  if (query.search) {
    const re = new RegExp(escapeRegex(query.search.toLowerCase()));
    filter.$or = [{ nameLower: re }, { email: re }];
  }
  const skip = (query.page - 1) * HOUSEHOLD_PAGE_SIZE;
  const [docs, total, summary] = await Promise.all([
    Household.find(filter, { invite: 0 }).sort({ nameLower: 1, _id: 1 }).skip(skip).limit(HOUSEHOLD_PAGE_SIZE).lean().then((d) => d as unknown as HouseholdDoc[]),
    Household.countDocuments(filter),
    summaryOf(wedding._id, events),
  ]);
  const guests = (await Guest.find({ householdId: { $in: docs.map((d) => d._id) } }, { householdId: 1, attendance: 1 }).lean()) as unknown as GuestDoc[];
  const byHousehold = new Map<string, GuestDoc[]>();
  for (const g of guests) byHousehold.set(String(g.householdId), [...(byHousehold.get(String(g.householdId)) ?? []), g]);
  const deadline = wedding.rsvp?.deadline ?? null;
  return {
    households: docs.map((h) => toHouseholdRow(h, byHousehold.get(String(h._id)) ?? [], events, zoneOf(wedding))),
    page: query.page,
    pageSize: HOUSEHOLD_PAGE_SIZE,
    total,
    summary,
    events: events.map((e) => ({ id: e.id, name: e.name, when: e.when })),
    rsvpDeadline: deadline ? formatDay(deadline) : null,
    display: { rsvpDeadline: deadline ? dayMonth(deadline) : "" },
  };
}

async function load(wedding: WeddingRef, householdId: string, session?: ClientSession) {
  if (!isValidObjectId(householdId)) return null;
  const q = Household.findOne({ _id: householdId, weddingId: wedding._id });
  if (session) q.session(session);
  return (await q.lean()) as unknown as HouseholdDoc | null;
}

async function detail(wedding: WeddingRef, h: HouseholdDoc, events?: EventInfo[], session?: ClientSession): Promise<HouseholdDetail> {
  const ev = events ?? (await eventsOf(wedding._id, zoneOf(wedding)));
  const q = Guest.find({ householdId: h._id });
  if (session) q.session(session);
  const guests = (await q.lean()) as unknown as GuestDoc[];
  return toHouseholdDetail(h, guests, ev, zoneOf(wedding), rsvpOpen(wedding, h));
}

/** One household with its people, or null. */
export async function householdOf(wedding: WeddingRef, householdId: string): Promise<HouseholdDetail | null> {
  await connectDb();
  const h = await load(wedding, householdId);
  return h ? detail(wedding, h) : null;
}

type FieldProblem = { field: string; message: string };

/** Every id must be an event of this wedding. Returns them in event order. */
function checkEvents(ids: string[], events: EventInfo[]): { ids: Types.ObjectId[] } | { problem: FieldProblem } {
  const known = new Set(events.map((e) => e.id));
  if (ids.some((id) => !known.has(id))) return { problem: { field: "invitedEventIds", message: "One of those events isn't in this wedding any more" } };
  return { ids: events.filter((e) => ids.includes(e.id)).map((e) => new Types.ObjectId(e.id)) };
}

export type CreateHouseholdResult =
  | { status: "created"; household: HouseholdDetail; link: string; invitation: InvitationSendResult }
  | { status: "too_many" }
  | { status: "invalid"; problem: FieldProblem };

export async function createHousehold(wedding: WeddingRef, user: PublicUser, input: CreateHouseholdInput): Promise<CreateHouseholdResult> {
  await connectDb();
  const events = await eventsOf(wedding._id, zoneOf(wedding));
  const checked = checkEvents(input.invitedEventIds, events);
  if ("problem" in checked) return { status: "invalid", problem: checked.problem };
  if ((await Household.countDocuments({ weddingId: wedding._id })) >= MAX_HOUSEHOLDS) return { status: "too_many" };

  const { token, invite } = issueLink();
  const now = new Date();
  const doc = await inTransaction(async (session) => {
    const [h] = await Household.create(
      [
        {
          weddingId: wedding._id,
          displayName: input.displayName,
          nameLower: input.displayName.toLowerCase(),
          email: input.email,
          phone: input.phone,
          invitedEventIds: checked.ids,
          invite,
          // Added after the deadline: they can still reply (the deadline is for everyone else).
          ...(rsvpOpen(wedding, { rsvp: {} } as HouseholdDoc) ? {} : { rsvp: { reopenedAt: new Date() } }),
          notes: input.notes,
          createdBy: user.id,
          updatedBy: user.id,
        },
      ],
      { session },
    );
    await Guest.create(
      [
        {
          weddingId: wedding._id,
          householdId: h._id,
          name: input.primaryGuestName,
          isPrimary: true,
          addedBy: "host",
          attendance: checked.ids.map((eventId) => ({ eventId, status: "pending", updatedAt: now })),
        },
      ],
      { session },
    );
    await log(session, wedding._id, { kind: "user", user }, "created", h, `${user.name} added ${h.displayName} to the guest list`);
    return h.toObject() as unknown as HouseholdDoc;
  });
  // After the commit: the household exists even if the email can't go out (it can be sent again).
  // Nothing after the commit may turn into an error: the household exists, and a retry would add it twice.
  const invitation = await sendInvitation(wedding._id, doc._id, token);
  const fresh = (await load(wedding, String(doc._id)).catch(() => null)) ?? doc;
  const household = await detail(wedding, fresh, events).catch(() => toHouseholdDetail(fresh, [], events, zoneOf(wedding), true));
  return { status: "created", household, link: invitationUrl(token), invitation };
}

export type HouseholdWriteResult =
  | { status: "updated"; household: HouseholdDetail }
  | { status: "not_found" }
  | { status: "conflict" }
  | { status: "invalid"; problem: FieldProblem };

/**
 * Runs `work` on the household as it was at `version`, inside a transaction, and stamps it as
 * changed. Refused with "conflict" when someone (the couple or the family) changed it since.
 */
async function changeHousehold(
  wedding: WeddingRef,
  user: PublicUser,
  householdId: string,
  version: string,
  work: (h: HouseholdDoc, session: ClientSession) => Promise<FieldProblem | null | void>,
  set: Record<string, unknown> = {},
): Promise<HouseholdWriteResult> {
  if (!isValidObjectId(householdId)) return { status: "not_found" };
  await connectDb();
  const at = new Date(version);
  if (Number.isNaN(at.getTime())) return { status: "conflict" };
  const events = await eventsOf(wedding._id, zoneOf(wedding));
  const result = await inTransaction(async (session) => {
    const stamped = (await Household.findOneAndUpdate(
      { _id: householdId, weddingId: wedding._id, updatedAt: at },
      { $set: { ...set, updatedBy: user.id } },
      { returnDocument: "after", runValidators: true, session },
    ).lean()) as unknown as HouseholdDoc | null;
    if (!stamped) {
      const exists = await Household.exists({ _id: householdId, weddingId: wedding._id }).session(session);
      return exists ? ("conflict" as const) : ("not_found" as const);
    }
    const problem = await work(stamped, session);
    if (problem) {
      // Undo the stamp too: nothing in the transaction is kept.
      throw new ProblemError(problem);
    }
    const synced = await syncRsvpStatus(session, (await load(wedding, householdId, session))!);
    return detail(wedding, synced, events, session);
  }).catch((err) => {
    if (err instanceof ProblemError) return err.problem;
    throw err;
  });
  if (result === "conflict" || result === "not_found") return { status: result };
  if ("field" in result) return { status: "invalid", problem: result };
  return { status: "updated", household: result };
}

class ProblemError extends Error {
  constructor(readonly problem: FieldProblem) {
    super(problem.message);
  }
}

export async function updateHousehold(wedding: WeddingRef, user: PublicUser, householdId: string, input: UpdateHouseholdInput): Promise<HouseholdWriteResult> {
  const set: Record<string, unknown> = {};
  if (input.displayName !== undefined) {
    set.displayName = input.displayName;
    set.nameLower = input.displayName.toLowerCase();
  }
  if (input.email !== undefined) set.email = input.email;
  if (input.phone !== undefined) set.phone = input.phone;
  if (input.notes !== undefined) set.notes = input.notes;

  let newIds: Types.ObjectId[] | null = null;
  if (input.invitedEventIds) {
    const events = await (connectDb().then(() => eventsOf(wedding._id, zoneOf(wedding))));
    const checked = checkEvents(input.invitedEventIds, events);
    if ("problem" in checked) return { status: "invalid", problem: checked.problem };
    newIds = checked.ids;
    set.invitedEventIds = newIds;
  }

  if (!Object.keys(set).length) {
    // Nothing to change: answer with the household as it is, without bumping its version.
    await connectDb();
    const current = await load(wedding, householdId);
    if (!current) return { status: "not_found" };
    if (current.updatedAt?.toISOString() !== input.version) return { status: "conflict" };
    return { status: "updated", household: await detail(wedding, current) };
  }
  return changeHousehold(wedding, user, householdId, input.version, async (h, session) => {
    const fields = Object.keys(set).filter((f) => f !== "nameLower");
    if (newIds) {
      const now = new Date();
      const keep = newIds.map(String);
      // Uninvited events leave everyone's attendance; newly invited ones start as "pending".
      await Guest.updateMany({ householdId: h._id }, { $pull: { attendance: { eventId: { $nin: newIds } } } }, { session });
      const guests = (await Guest.find({ householdId: h._id }, { attendance: 1 }).session(session).lean()) as unknown as GuestDoc[];
      for (const g of guests) {
        const has = new Set(g.attendance.map((a) => String(a.eventId)));
        const add = keep.filter((id) => !has.has(id)).map((id) => ({ eventId: new Types.ObjectId(id), status: "pending", updatedAt: now }));
        if (add.length) await Guest.updateOne({ _id: g._id }, { $push: { attendance: { $each: add } } }, { session });
      }
    }
    if (fields.length) await log(session, wedding._id, { kind: "user", user }, "updated", h, `${user.name} updated ${h.displayName}`, { fields });
  }, set);
}

/** Deletes a household and its people. */
export async function deleteHousehold(wedding: WeddingRef, user: PublicUser, householdId: string): Promise<boolean> {
  if (!isValidObjectId(householdId)) return false;
  await connectDb();
  return inTransaction(async (session) => {
    const h = (await Household.findOneAndDelete({ _id: householdId, weddingId: wedding._id }, { session }).lean()) as unknown as HouseholdDoc | null;
    if (!h) return false;
    await Guest.deleteMany({ householdId: h._id }, { session });
    await log(session, wedding._id, { kind: "user", user }, "deleted", h, `${user.name} removed ${h.displayName} from the guest list`);
    return true;
  });
}

export type GuestWriteResult = HouseholdWriteResult | { status: "too_many" } | { status: "guest_not_found" } | { status: "primary" };

export async function addGuest(wedding: WeddingRef, user: PublicUser, householdId: string, input: AddGuestInput): Promise<GuestWriteResult> {
  let full = false;
  const result = await changeHousehold(wedding, user, householdId, input.version, async (h, session) => {
    if ((await Guest.countDocuments({ householdId: h._id }).session(session)) >= MAX_GUESTS_PER_HOUSEHOLD) {
      full = true;
      return { field: "name", message: `A family can have up to ${MAX_GUESTS_PER_HOUSEHOLD} people` };
    }
    const now = new Date();
    await Guest.create(
      [
        {
          weddingId: wedding._id,
          householdId: h._id,
          name: input.name,
          notes: input.notes,
          addedBy: "host",
          attendance: h.invitedEventIds.map((eventId) => ({ eventId, status: "pending", updatedAt: now })),
        },
      ],
      { session },
    );
    await log(session, wedding._id, { kind: "user", user }, "guest_added", h, `${user.name} added ${input.name} to ${h.displayName}`);
  });
  return full ? { status: "too_many" } : result;
}

export async function updateGuest(wedding: WeddingRef, user: PublicUser, householdId: string, guestId: string, input: UpdateGuestInput): Promise<GuestWriteResult> {
  if (!isValidObjectId(guestId)) return { status: "guest_not_found" };
  let missing = false;
  const result = await changeHousehold(wedding, user, householdId, input.version, async (h, session) => {
    const guest = (await Guest.findOne({ _id: guestId, householdId: h._id }).session(session).lean()) as unknown as GuestDoc | null;
    if (!guest) {
      missing = true;
      return { field: "guest", message: "That person isn't in this family any more" };
    }
    const set: Record<string, unknown> = {};
    if (input.name !== undefined) set.name = input.name;
    if (input.notes !== undefined) set.notes = input.notes;
    if (input.attendance) {
      const invited = new Set(h.invitedEventIds.map(String));
      if (input.attendance.some((a) => !invited.has(a.eventId))) return { field: "attendance", message: "This family isn't invited to one of those events" };
      const now = new Date();
      const answers = new Map(input.attendance.map((a) => [a.eventId, a.status]));
      set.attendance = guest.attendance.map((a) => {
        const answer = answers.get(String(a.eventId));
        return answer && answer !== a.status ? { eventId: a.eventId, status: answer, updatedAt: now } : a;
      });
    }
    if (!Object.keys(set).length) return;
    await Guest.updateOne({ _id: guest._id }, { $set: set }, { session, runValidators: true });
    await log(
      session,
      wedding._id,
      { kind: "user", user },
      input.attendance ? "rsvp_changed" : "guest_updated",
      h,
      input.attendance ? `${user.name} updated ${input.name ?? guest.name}'s RSVP` : `${user.name} updated ${guest.name}`,
    );
  });
  return missing ? { status: "guest_not_found" } : result;
}

export async function removeGuest(wedding: WeddingRef, user: PublicUser, householdId: string, guestId: string, version: string): Promise<GuestWriteResult> {
  if (!isValidObjectId(guestId)) return { status: "guest_not_found" };
  let outcome: "missing" | "primary" | null = null;
  const result = await changeHousehold(wedding, user, householdId, version, async (h, session) => {
    const guest = (await Guest.findOne({ _id: guestId, householdId: h._id }).session(session).lean()) as unknown as GuestDoc | null;
    if (!guest) {
      outcome = "missing";
      return { field: "guest", message: "That person isn't in this family any more" };
    }
    if (guest.isPrimary) {
      outcome = "primary";
      return { field: "guest", message: "The main contact can't be removed" };
    }
    await Guest.deleteOne({ _id: guest._id }, { session });
    await log(session, wedding._id, { kind: "user", user }, "guest_removed", h, `${user.name} removed ${guest.name} from ${h.displayName}`);
  });
  if (outcome === "missing") return { status: "guest_not_found" };
  if (outcome === "primary") return { status: "primary" };
  return result;
}

/** Lets one household change its RSVP after the deadline (PRD 9.3). */
export async function reopenRsvp(
  wedding: WeddingRef,
  user: PublicUser,
  householdId: string,
  version: string,
): Promise<HouseholdWriteResult | { status: "still_open" }> {
  if (!isValidObjectId(householdId)) return { status: "not_found" };
  await connectDb();
  const current = await load(wedding, householdId);
  if (!current) return { status: "not_found" };
  // Only after the deadline: before it, the family can already change it, and a reopen would
  // otherwise exempt them from a deadline that hasn't arrived yet.
  if (rsvpOpen(wedding, { rsvp: { ...current.rsvp, reopenedAt: undefined } } as HouseholdDoc)) return { status: "still_open" };
  return changeHousehold(
    wedding,
    user,
    householdId,
    version,
    async (h, session) => {
      await log(session, wedding._id, { kind: "user", user }, "rsvp_reopened", h, `${user.name} reopened ${h.displayName}'s RSVP`);
    },
    { "rsvp.reopenedAt": new Date() },
  );
}

/** The household's current link, for copying. `null` link: the stored copy can't be read any more. */
export async function linkOf(wedding: WeddingRef, householdId: string): Promise<{ link: string | null } | null> {
  if (!isValidObjectId(householdId)) return null;
  await connectDb();
  const h = await Household.findOne({ _id: householdId, weddingId: wedding._id }, { invite: 1 }).lean();
  if (!h) return null;
  const token = h.invite?.tokenEnc ? decryptToken(h.invite.tokenEnc) : null;
  return { link: token ? invitationUrl(token) : null };
}

/** Replaces the household's link: the old one stops working at once (PRD 8.5). */
export async function rotateLink(wedding: WeddingRef, user: PublicUser, householdId: string, version: string) {
  const { token, invite } = issueLink();
  const result = await changeHousehold(
    wedding,
    user,
    householdId,
    version,
    async (h, session) => {
      await log(session, wedding._id, { kind: "user", user }, "link_replaced", h, `${user.name} made a new invitation link for ${h.displayName}`);
    },
    { invite },
  );
  if (result.status !== "updated") return result;
  // The old link no longer works, so the family gets the new one by email straight away.
  const invitation = await sendInvitation(wedding._id, new Types.ObjectId(householdId), token);
  return { ...result, household: (await householdOf(wedding, householdId).catch(() => null)) ?? result.household, link: invitationUrl(token), invitation };
}

/** Emails the household its invitation again (after a failure, or a changed email address). */
export async function resendInvitation(wedding: WeddingRef, user: PublicUser, householdId: string, canRemind: boolean) {
  if (!isValidObjectId(householdId)) return null;
  await connectDb();
  const h = await load(wedding, householdId);
  if (!h) return null;
  // Members can retry a failed send or send to a changed address. Sending again to an address that
  // already has it is a reminder, which only the bride and groom send (PRD 9.5).
  const alreadyThere = h.invitation?.status === "sent" && h.invitation?.sentTo === h.email;
  if (alreadyThere && !canRemind) return { status: "reminder_owner_only" as const };
  const invitation = await sendInvitation(wedding._id, h._id);
  if (invitation.sent) {
    await inTransaction((session) => log(session, wedding._id, { kind: "user", user }, "invitation_sent", h, `${user.name} sent ${h.displayName} their invitation again`)).catch(
      (err) => console.error("[guests] activity log failed", err),
    );
  }
  const household = (await householdOf(wedding, householdId).catch(() => null)) ?? (await detail(wedding, h));
  return { status: "done" as const, invitation, household };
}

/** Sets or clears the wedding's RSVP deadline (a day, inclusive, in the wedding's time zone). */
export async function setRsvpDeadline(wedding: WeddingRef & { startDate?: Date | null }, user: PublicUser, day: string | null): Promise<FieldProblem | null> {
  await connectDb();
  if (day) {
    const today = todayIn(zoneOf(wedding));
    if (day < today) return { field: "rsvpDeadline", message: "Pick today or a later date" };
    if (wedding.startDate && day > formatDay(wedding.startDate)) return { field: "rsvpDeadline", message: "Pick a date on or before the wedding starts" };
  }
  await inTransaction(async (session) => {
    await Wedding.updateOne(
      { _id: wedding._id },
      day ? { $set: { "rsvp.deadline": new Date(`${day}T00:00:00Z`) } } : { $unset: { "rsvp.deadline": 1 } },
      { session },
    );
    // A reopen was for the old deadline; a new one applies to everyone again.
    await Household.updateMany({ weddingId: wedding._id, "rsvp.reopenedAt": { $exists: true } }, { $unset: { "rsvp.reopenedAt": 1 } }, { session });
    await ActivityLog.create(
      [
        {
          weddingId: wedding._id,
          actor: { kind: "user", userId: user.id, name: user.name },
          module: "guests",
          action: "deadline_set",
          summary: day ? `${user.name} set the RSVP deadline to ${dayMonth(new Date(`${day}T00:00:00Z`))}` : `${user.name} removed the RSVP deadline`,
        },
      ],
      { session },
    );
  });
  return null;
}

/** Spreadsheet apps run cells starting with these as formulas; a leading ' keeps them as text. */
function cell(value: string): string {
  // Phone numbers are validated to "+" and digits, so they are safe as they are.
  const safe = /^[=+\-@\t\r]/.test(value) && !/^\+\d{8,15}$/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

const ATTENDANCE_LABEL: Record<AttendanceStatus, string> = { attending: "Yes", not_attending: "No", pending: "No response" };

/** CSV of every household and person with their answer per event (PRD 7.3). One row per person. */
export async function exportCsv(wedding: WeddingRef): Promise<string> {
  await connectDb();
  const events = await eventsOf(wedding._id, zoneOf(wedding));
  const [households, guests] = await Promise.all([
    Household.find({ weddingId: wedding._id }, { invite: 0 }).sort({ nameLower: 1, _id: 1 }).limit(MAX_HOUSEHOLDS).lean().then((d) => d as unknown as HouseholdDoc[]),
    Guest.find({ weddingId: wedding._id }).lean().then((d) => d as unknown as GuestDoc[]),
  ]);
  const byHousehold = new Map<string, GuestDoc[]>();
  for (const g of guests) byHousehold.set(String(g.householdId), [...(byHousehold.get(String(g.householdId)) ?? []), g]);
  const header = ["Household", "Email", "Phone", "RSVP", "Guest", "Main contact", "Added by", "Notes", ...events.map((e) => e.name)];
  const rows = [header];
  for (const h of households) {
    const people = (byHousehold.get(String(h._id)) ?? []).sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0));
    for (const g of people) {
      const by = new Map(g.attendance.map((a) => [String(a.eventId), a.status as AttendanceStatus]));
      rows.push([
        h.displayName,
        h.email ?? "",
        h.phone ?? "",
        RSVP_LABEL[(h.rsvp?.status ?? "not_responded") as RsvpStatus],
        g.name,
        g.isPrimary ? "Yes" : "",
        g.addedBy === "guest" ? "Family" : "Couple",
        g.notes ?? "",
        ...events.map((e) => (by.has(e.id) ? ATTENDANCE_LABEL[by.get(e.id)!] : "Not invited")),
      ]);
    }
  }
  return "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}
