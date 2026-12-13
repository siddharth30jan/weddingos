import "server-only";
import type { Types } from "mongoose";
import { hitAll } from "../auth/rateLimit";
import { hashToken } from "../auth/tokens";
import { sendEmail } from "../email/send";
import { invitationEmail } from "../email/templates";
import { coupleOf } from "../members/invites";
import { Household, type HouseholdDoc } from "../models/Household";
import { Wedding } from "../models/Wedding";
import { formatDay, todayIn } from "../weddings/dates";
import { eventsOf } from "./households";
import { decryptToken, invitationUrl } from "./link";
import { dayMonth } from "./present";

/** Invitation emails per wedding per day (PRD 14: the daily email allowance), and per household. */
const invitationBudget = (weddingId: string) => ({ key: `email:invitation:wedding:${weddingId}`, limit: 100, windowSeconds: 86_400 });
const householdBudget = (householdId: string) => ({ key: `email:invitation:household:${householdId}`, limit: 5, windowSeconds: 86_400 });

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
    // Only ever the household's current link: a token from before "Make a new link" is not sent.
    const given = token && household.invite?.tokenHash === hashToken(token) ? token : null;
    const linkToken = given ?? (household.invite?.tokenEnc ? decryptToken(household.invite.tokenEnc) : null);
    if (!linkToken) return { sent: false, reason: "link_unreadable" };
    const to = household.email;
    // Claim an attempt number first, so two sends at once get different idempotency keys and a
    // retry after a timeout is a new attempt (not swallowed by Resend's 24-hour key memory).
    const claimed = await Household.findOneAndUpdate(
      { _id: household._id },
      { $inc: { "invitation.attempts": 1 }, $set: { "invitation.lastAttemptAt": new Date() } },
      { returnDocument: "after", timestamps: false, projection: { invitation: 1 } },
    ).lean();
    const attempt = claimed?.invitation?.attempts ?? 1;
    const record = async (ok: boolean) =>
      Household.updateOne(
        // A later attempt's outcome wins over an earlier one that finishes last.
        { _id: household._id, "invitation.attempts": attempt },
        { $set: { "invitation.status": ok ? "sent" : "failed", ...(ok ? { "invitation.lastSentAt": new Date(), "invitation.sentTo": to } : {}) } },
        { timestamps: false },
      );
    if (await hitAll([invitationBudget(String(weddingId)), householdBudget(String(household._id))])) {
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
      // A deadline that has already passed isn't shown (the household was added late and reopened).
      deadline: wedding.rsvp?.deadline && formatDay(wedding.rsvp.deadline) >= todayIn(wedding.timezone ?? "Asia/Kolkata") ? dayMonth(wedding.rsvp.deadline) : null,
    });
    const { sent } = await sendEmail({
      type: "invitation",
      to: household.email,
      weddingId,
      householdId: household._id,
      // One send per link and attempt number: a retried request can't email twice.
      idempotencyKey: `invitation:${household._id}:${attempt}`,
      ...message,
    });
    await record(sent);
    return sent ? { sent: true } : { sent: false, reason: "failed" };
  } catch (err) {
    console.error("[guests] invitation email failed", err);
    return { sent: false, reason: "failed" };
  }
}
