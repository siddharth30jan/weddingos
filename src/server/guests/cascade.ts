import "server-only";
import type { ClientSession, Types } from "mongoose";
import { rsvpStatusOf, type AttendanceStatus } from "@/lib/guestRules";
import { Guest } from "../models/Guest";
import { Household } from "../models/Household";

/**
 * When an event is deleted: no household is invited to it any more, nobody's answer for it is
 * counted, and each affected household's RSVP state is worked out again from what is left (someone
 * who was only coming to that event no longer counts as "responded"). Runs in the delete's
 * transaction.
 */
export async function uninviteEvent(session: ClientSession, weddingId: Types.ObjectId, eventId: Types.ObjectId) {
  const affected = await Household.find({ weddingId, invitedEventIds: eventId }, { _id: 1, rsvp: 1 }).session(session).lean();
  if (!affected.length) return;
  const ids = affected.map((h) => h._id);
  await Household.updateMany({ _id: { $in: ids } }, { $pull: { invitedEventIds: eventId } }, { session });
  await Guest.updateMany({ weddingId, householdId: { $in: ids } }, { $pull: { attendance: { eventId } } }, { session });

  const guests = await Guest.find({ householdId: { $in: ids } }, { householdId: 1, attendance: 1 }).session(session).lean();
  const byHousehold = new Map<string, { attendance: { status: AttendanceStatus }[] }[]>();
  for (const g of guests) {
    const list = byHousehold.get(String(g.householdId)) ?? [];
    list.push({ attendance: g.attendance.map((a) => ({ status: a.status as AttendanceStatus })) });
    byHousehold.set(String(g.householdId), list);
  }
  const changes = affected.flatMap((h) => {
    const status = rsvpStatusOf(byHousehold.get(String(h._id)) ?? []);
    return status === h.rsvp?.status ? [] : [{ updateOne: { filter: { _id: h._id }, update: { $set: { "rsvp.status": status } } } }];
  });
  if (changes.length) await Household.bulkWrite(changes, { session });
}
