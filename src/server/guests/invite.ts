import "server-only";
import type { Types } from "mongoose";
import { hitAll } from "../auth/rateLimit";
import { sendEmail } from "../email/send";
import { invitationEmail } from "../email/templates";
import { coupleOf } from "../members/invites";
import { Household, type HouseholdDoc } from "../models/Household";
import { Wedding } from "../models/Wedding";
import { formatDay } from "../weddings/dates";
import { eventsOf } from "./households";
import { decryptToken, invitationUrl } from "./link";
import { dayMonth } from "./present";

/** Invitation emails per wedding per day (PRD 14: the daily email allowance). */
const invitationBudget = (weddingId: string) => ({ key: `email:invitation:wedding:${weddingId}`, limit: 100, windowSeconds: 86_400 });

export type InvitationSendResult = { sent: true } | { sent: false; reason: "failed" | "daily_limit" | "no_email" | "link_unreadable" };

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const range = (a: string, b: string) => {
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  if (a === b) return `${ad} ${MONTHS[am - 1]} ${ay}`;
  if (ay === by && am === bm) return `${ad} – ${bd} ${MONTHS[am - 1]} ${ay}`;
  return `${ad} ${MONTHS[am - 1]} – ${bd} ${MONTHS[bm - 1]} ${by}`;
};

/**
 * Emails a household its invitation (PRD 8.3): the couple, the dates, only the events this
 * household is invited to, and its private link. Records the outcome on the household without
 * changing its version, so sending never clashes with someone editing it. Never throws.
 * `token` is the link's token when the caller has it (just created); otherwise the stored copy is used.
 */
export async function sendInvitation(weddingId: Types.ObjectId, householdId: Types.ObjectId, token?: string): Promise<InvitationSendResult> {
  try {
    const household = (await Household.findOne({ _id: householdId, weddingId }).lean()) as unknown as HouseholdDoc | null;
    if (!household?.email) return { sent: false, reason: "no_email" };
    const linkToken = token ?? (household.invite?.tokenEnc ? decryptToken(household.invite.tokenEnc) : null);
    if (!linkToken) return { sent: false, reason: "link_unreadable" };
    const record = async (ok: boolean) =>
      Household.updateOne(
        { _id: household._id },
        { $set: { "invitation.status": ok ? "sent" : "failed", "invitation.lastAttemptAt": new Date(), ...(ok ? { "invitation.lastSentAt": new Date() } : {}) }, $inc: { "invitation.attempts": 1 } },
        { timestamps: false },
      );
    if (await hitAll([invitationBudget(String(weddingId))])) {
      await record(false);
      return { sent: false, reason: "daily_limit" };
    }
    const wedding = await Wedding.findById(weddingId).lean();
    if (!wedding) return { sent: false, reason: "failed" };
    const invited = new Set(household.invitedEventIds.map(String));
    const events = (await eventsOf(weddingId, wedding.timezone ?? "Asia/Kolkata")).filter((e) => invited.has(e.id));
    const message = invitationEmail({
      household: household.displayName,
      couple: coupleOf(wedding as unknown as Parameters<typeof coupleOf>[0]),
      dates: range(formatDay(wedding.startDate), formatDay(wedding.endDate)),
      city: wedding.venue?.city ?? "",
      events: events.map((e) => ({ name: e.name, when: e.when, venue: e.venue })),
      link: invitationUrl(linkToken),
      deadline: wedding.rsvp?.deadline ? dayMonth(wedding.rsvp.deadline) : null,
    });
    const { sent } = await sendEmail({
      type: "invitation",
      to: household.email,
      weddingId,
      householdId: household._id,
      // One send per link and attempt number: a retried request can't email twice.
      idempotencyKey: `invitation:${household._id}:${household.invite?.issuedAt?.getTime() ?? 0}:${household.invitation?.attempts ?? 0}`,
      ...message,
    });
    await record(sent);
    return sent ? { sent: true } : { sent: false, reason: "failed" };
  } catch (err) {
    console.error("[guests] invitation email failed", err);
    return { sent: false, reason: "failed" };
  }
}
