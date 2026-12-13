import "server-only";
import { Types } from "mongoose";
import { MAX_GUESTS_PER_HOUSEHOLD, rsvpStatusOf, type AttendanceStatus, type RsvpStatus } from "@/lib/guestRules";
import { invitationRoute } from "@/lib/routes";
import { hashToken } from "../auth/tokens";
import { hitAll } from "../auth/rateLimit";
import { connectDb } from "../db/connect";
import { inTransaction } from "../db/transaction";
import { sendEmail } from "../email/send";
import { rsvpConfirmationEmail } from "../email/templates";
import { appUrl } from "../http/appUrl";
import { coupleOf } from "../members/invites";
import { Guest, type GuestDoc } from "../models/Guest";
import { Household, type HouseholdDoc } from "../models/Household";
import { Wedding } from "../models/Wedding";
import { formatDay } from "../weddings/dates";
import { eventsOf, logGuestActivity, rsvpOpen } from "./households";
import { looksLikeToken } from "./link";
import { dayMonth, guestOrder, toPublicGuest, type EventInfo } from "./present";
import type { RsvpInput } from "./schemas";

class Refused extends Error {}

/** Confirmation emails per household per day; past it the RSVP still saves, without an email. */
const confirmationBudget = (householdId: string) => ({ key: `rsvp:email:household:${householdId}`, limit: 20, windowSeconds: 86_400 });

type WeddingLean = {
  _id: Types.ObjectId;
  partners: { name: string; role: string }[];
  startDate: Date;
  endDate: Date;
  timezone?: string | null;
  venue?: { name?: string | null; city?: string | null } | null;
  story?: string | null;
  rsvp?: { deadline?: Date | null } | null;
};

/** The household and wedding behind a link, or null for a link that doesn't (or no longer) work. */
async function lookup(token: string) {
  if (!looksLikeToken(token)) return null;
  await connectDb();
  const household = (await Household.findOne({ "invite.tokenHash": hashToken(token) }, { invite: 0 }).lean()) as unknown as HouseholdDoc | null;
  if (!household) return null;
  const wedding = (await Wedding.findById(household.weddingId).lean()) as unknown as WeddingLean | null;
  if (!wedding) return null;
  return { household, wedding };
}

function present(wedding: WeddingLean, household: HouseholdDoc, guests: GuestDoc[], allEvents: EventInfo[]) {
  const invited = new Set(household.invitedEventIds.map(String));
  // Only this household's events, never the rest of the wedding (PRD 8.5).
  const events = allEvents.filter((e) => invited.has(e.id));
  const deadline = wedding.rsvp?.deadline ?? null;
  const status = (household.rsvp?.status ?? "not_responded") as RsvpStatus;
  return {
    wedding: {
      couple: coupleOf(wedding),
      bride: wedding.partners.find((p) => p.role === "bride")?.name ?? "",
      groom: wedding.partners.find((p) => p.role === "groom")?.name ?? "",
      startDate: formatDay(wedding.startDate),
      endDate: formatDay(wedding.endDate),
      city: wedding.venue?.city ?? "",
      story: wedding.story ?? "",
    },
    household: { displayName: household.displayName, email: household.email ?? "" },
    events: events.map((e) => ({ id: e.id, name: e.name, when: e.when, venue: e.venue })),
    guests: [...guests].sort(guestOrder).map((g) => toPublicGuest(g, events)),
    rsvp: { status, note: household.rsvp?.note ?? "", answered: status !== "not_responded" },
    deadline: deadline ? dayMonth(deadline) : null,
    /** Whether the family can still change their answers here. */
    open: rsvpOpen(wedding, household),
    version: household.updatedAt ? new Date(household.updatedAt).toISOString() : "",
  };
}

export type PublicInvitation = ReturnType<typeof present>;

/** What a household's link shows (API 12.1), or null when the link doesn't work. */
export async function invitationFor(token: string): Promise<PublicInvitation | null> {
  const found = await lookup(token);
  if (!found) return null;
  const { household, wedding } = found;
  const [guests, events] = await Promise.all([
    Guest.find({ householdId: household._id }).lean().then((d) => d as unknown as GuestDoc[]),
    eventsOf(wedding._id, wedding.timezone ?? "Asia/Kolkata"),
  ]);
  return present(wedding, household, guests, events);
}

export type SubmitRsvpResult =
  | { status: "saved"; invitation: PublicInvitation; emailSent: boolean | null }
  | { status: "gone" }
  | { status: "closed" }
  | { status: "conflict" }
  | { status: "invalid"; problem: { field: string; message: string } };

/**
 * Saves a household's whole RSVP (PRD 9): who is coming to which of their events, people added or
 * removed, and a note. In one transaction with the household's state and an activity entry
 * (Database design 6.3); the confirmation email goes after the commit.
 */
export async function submitRsvp(token: string, input: RsvpInput): Promise<SubmitRsvpResult> {
  const found = await lookup(token);
  if (!found) return { status: "gone" };
  const { household, wedding } = found;
  if (!rsvpOpen(wedding, household)) return { status: "closed" };
  const at = new Date(input.version);
  if (Number.isNaN(at.getTime()) || household.updatedAt?.getTime() !== at.getTime()) return { status: "conflict" };

  const invited = household.invitedEventIds.map(String);
  if (!invited.length) return { status: "invalid", problem: { field: "guests", message: "There are no celebrations on your invitation right now. Please check with the couple" } };
  const invitedSet = new Set(invited);
  for (const g of input.guests) {
    if (g.attending.some((id) => !invitedSet.has(id))) return { status: "invalid", problem: { field: "guests", message: "Pick only from your invited celebrations" } };
  }
  const allEvents = await eventsOf(wedding._id, wedding.timezone ?? "Asia/Kolkata");
  const now = new Date();
  const attendanceFor = (attending: string[]) =>
    invited.map((eventId) => ({
      eventId: new Types.ObjectId(eventId),
      status: (!input.declined && attending.includes(eventId) ? "attending" : "not_attending") as AttendanceStatus,
      updatedAt: now,
    }));

  const result = await inTransaction(async (session) => {
    // Claim this version first: a second submit made from the same page is refused.
    const claimed = await Household.findOneAndUpdate(
      { _id: household._id, updatedAt: household.updatedAt },
      { $set: { "rsvp.note": input.note, "rsvp.lastRespondedAt": now } },
      { returnDocument: "after", session },
    ).lean();
    if (!claimed) return "conflict" as const;

    const existing = (await Guest.find({ householdId: household._id }).session(session).lean()) as unknown as GuestDoc[];
    const byId = new Map(existing.map((g) => [String(g._id), g]));
    const primary = existing.find((g) => g.isPrimary);
    const sent = input.guests.filter((g) => g.id).map((g) => g.id!);
    // A problem found here undoes the claim above too (the transaction is aborted).
    if (sent.some((id) => !byId.has(id)) || new Set(sent).size !== sent.length) {
      throw new Refused("Someone on this list was changed by the couple. Reload the page and try again");
    }
    if (primary && !sent.includes(String(primary._id))) throw new Refused(`${primary.name} is the main contact and can't be removed`);
    if (input.guests.length > MAX_GUESTS_PER_HOUSEHOLD) throw new Refused(`Up to ${MAX_GUESTS_PER_HOUSEHOLD} people per family`);

    const removed = existing.filter((g) => !g.isPrimary && !sent.includes(String(g._id)));
    if (removed.length) await Guest.deleteMany({ _id: { $in: removed.map((g) => g._id) } }, { session });
    const added: string[] = [];
    for (const g of input.guests) {
      const attendance = attendanceFor(g.attending);
      if (g.id) {
        await Guest.updateOne({ _id: g.id }, { $set: { name: g.name, notes: g.notes, attendance } }, { session, runValidators: true });
      } else {
        added.push(g.name);
        await Guest.create(
          [{ weddingId: wedding._id, householdId: household._id, name: g.name, notes: g.notes, addedBy: "guest", attendance }],
          { session },
        );
      }
    }
    const status = rsvpStatusOf(input.guests.map((g) => ({ attendance: attendanceFor(g.attending) })));
    const saved = (await Household.findOneAndUpdate(
      { _id: household._id },
      {
        $set: {
          "rsvp.status": status,
          ...(household.rsvp?.firstRespondedAt ? {} : { "rsvp.firstRespondedAt": now }),
        },
      },
      { returnDocument: "after", session },
    ).lean()) as unknown as HouseholdDoc;
    const first = !household.rsvp?.firstRespondedAt;
    const summary =
      status === "declined"
        ? `${household.displayName} can't make it`
        : `${household.displayName} ${first ? "replied" : "changed their RSVP"}: ${input.guests.filter((g) => !input.declined && g.attending.length).length} coming`;
    await logGuestActivity(session, wedding._id, { kind: "guest", name: household.displayName }, first ? "rsvp_submitted" : "rsvp_changed", household, summary, {
      added: added.length,
      removed: removed.length,
    });
    const guests = (await Guest.find({ householdId: household._id }).session(session).lean()) as unknown as GuestDoc[];
    return { saved, guests };
  }).catch((err) => {
    if (err instanceof Refused) return { field: "guests", message: err.message };
    throw err;
  });

  if (result === "conflict") return { status: "conflict" };
  if ("field" in result) return { status: "invalid", problem: result };
  const invitation = present(wedding, result.saved, result.guests, allEvents);
  const emailSent = await confirm(wedding, result.saved, invitation, token);
  return { status: "saved", invitation, emailSent };
}

/** The confirmation email (PRD 9.3). Never throws; null when the household has no email. */
async function confirm(wedding: WeddingLean, household: HouseholdDoc, invitation: PublicInvitation, token: string): Promise<boolean | null> {
  if (!household.email) return null;
  try {
    if (await hitAll([confirmationBudget(String(household._id))])) return false;
    const names = (eventId: string) => invitation.guests.filter((g) => g.attendance.some((a) => a.eventId === eventId && a.status === "attending")).map((g) => g.name);
    const message = rsvpConfirmationEmail({
      household: household.displayName,
      couple: invitation.wedding.couple,
      events: invitation.events.map((e) => ({ name: e.name, when: e.when, people: names(e.id) })),
      declined: invitation.rsvp.status === "declined",
      link: `${appUrl()}${invitationRoute(token)}`,
      deadline: invitation.deadline,
    });
    const { sent } = await sendEmail({ type: "rsvp_confirmation", to: household.email, weddingId: wedding._id, householdId: household._id, ...message });
    return sent;
  } catch (err) {
    console.error("[rsvp] confirmation email failed", err);
    return false;
  }
}
