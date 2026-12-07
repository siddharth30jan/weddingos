import "server-only";
import mongoose, { type Types } from "mongoose";
import { INVITE_DAYS } from "@/lib/permissions";
import { joinRoute } from "@/lib/routes";
import { connectDb } from "../db/connect";
import { hashToken, newToken } from "../auth/tokens";
import type { PublicUser } from "../auth/session";
import { sendEmail } from "../email/send";
import { memberInviteEmail } from "../email/templates";
import { appUrl } from "../http/appUrl";
import { ActivityLog } from "../models/ActivityLog";
import { User } from "../models/User";
import { Wedding } from "../models/Wedding";
import { WorkspaceInvite } from "../models/WorkspaceInvite";
import { WorkspaceMember } from "../models/WorkspaceMember";
import { shortDate } from "./queries";

const INVITE_MS = INVITE_DAYS * 24 * 60 * 60 * 1000;

type WeddingLike = { _id: Types.ObjectId; name: string; timezone?: string | null; partners: { name: string; role: string }[] };

/** "Meera & Aarav": first names of the couple, bride first. */
export function coupleOf(w: Pick<WeddingLike, "partners">): string {
  const first = (role: string) => w.partners.find((p) => p.role === role)?.name.split(/\s+/)[0] ?? "";
  return [first("bride"), first("groom")].filter(Boolean).join(" & ");
}

/** The email for an invite. Built before anything is saved, so a config error (no APP_URL) changes nothing. */
function inviteMessage(invite: { name: string; expiresAt: Date }, wedding: WeddingLike, inviter: PublicUser, token: string) {
  return memberInviteEmail({
    inviteeName: invite.name,
    inviterName: inviter.name,
    couple: coupleOf(wedding),
    link: `${appUrl()}${joinRoute(token)}`,
    expiresOn: shortDate(invite.expiresAt, wedding.timezone ?? "Asia/Kolkata"),
  });
}

function log(wedding: WeddingLike, inviter: PublicUser, action: string, invite: { _id: Types.ObjectId; name: string }, summary: string) {
  return ActivityLog.create({
    weddingId: wedding._id,
    actor: { kind: "user", userId: inviter.id, name: inviter.name },
    module: "members",
    action,
    target: { kind: "invite", id: invite._id, label: invite.name },
    summary,
  });
}

function freshLink(inviter: PublicUser) {
  const token = newToken();
  const now = new Date();
  return {
    token,
    fields: { tokenHash: hashToken(token), sentAt: now, expiresAt: new Date(now.getTime() + INVITE_MS), invitedBy: inviter.id },
  };
}

export type SendResult = { status: "sent"; invite: InviteDoc; emailSent: boolean } | { status: "already_invited" };
type InviteDoc = NonNullable<Awaited<ReturnType<typeof WorkspaceInvite.findOne>>>;

/**
 * Creates the invite and emails it. An open invite to the same email that has expired is
 * renewed instead; one that is still valid answers `already_invited` (use Resend).
 * Callers have already checked the person is not in the wedding.
 */
export async function sendInvite(wedding: WeddingLike, inviter: PublicUser, input: { name: string; email: string }): Promise<SendResult> {
  await connectDb();
  const { token, fields } = freshLink(inviter);
  const message = inviteMessage({ name: input.name, expiresAt: fields.expiresAt }, wedding, inviter, token);

  // Renew an expired open invite in one atomic step (only if it is still pending and expired).
  const renewed = await WorkspaceInvite.findOneAndUpdate(
    { weddingId: wedding._id, email: input.email, status: "pending", expiresAt: { $lte: new Date() } },
    { $set: { ...fields, name: input.name } },
    { new: true },
  );
  let invite: InviteDoc | null = renewed;
  if (!invite) {
    try {
      invite = await WorkspaceInvite.create({ weddingId: wedding._id, name: input.name, email: input.email, role: "member", ...fields });
    } catch (err) {
      // An open invite exists (still valid), or a simultaneous invite won the race on the partial unique index.
      if ((err as { code?: number }).code === 11000) return { status: "already_invited" };
      throw err;
    }
  }
  await log(wedding, inviter, "invited", invite, `${inviter.name} invited ${input.name}`);
  const { sent } = await sendEmail({ type: "member_invite", to: input.email, weddingId: wedding._id, ...message });
  return { status: "sent", invite, emailSent: sent };
}

/**
 * Re-sends an open invite with a fresh link and 7 more days; the old link stops working.
 * Atomic: an invite withdrawn or accepted in the meantime is not touched and no email goes out.
 */
export async function resendInvite(inviteId: string, wedding: WeddingLike, inviter: PublicUser) {
  await connectDb();
  const current = await WorkspaceInvite.findOne({ _id: inviteId, weddingId: wedding._id, status: "pending" }, { name: 1 }).lean();
  if (!current) return null;
  const { token, fields } = freshLink(inviter);
  const message = inviteMessage({ name: current.name, expiresAt: fields.expiresAt }, wedding, inviter, token);
  const invite = await WorkspaceInvite.findOneAndUpdate(
    { _id: inviteId, weddingId: wedding._id, status: "pending" },
    { $set: fields },
    { new: true },
  );
  if (!invite) return null;
  await log(wedding, inviter, "resent", invite, `${inviter.name} resent ${invite.name}'s invite`);
  const { sent } = await sendEmail({ type: "member_invite", to: invite.email, weddingId: wedding._id, ...message });
  return { invite, emailSent: sent };
}

/** Withdraws an open invite; its link stops working. */
export async function withdrawInvite(inviteId: string, wedding: WeddingLike, actor: PublicUser) {
  await connectDb();
  const invite = await WorkspaceInvite.findOneAndUpdate(
    { _id: inviteId, weddingId: wedding._id, status: "pending" },
    { $set: { status: "revoked" } },
    { new: true },
  );
  if (invite) await log(wedding, actor, "withdrew", invite, `${actor.name} withdrew ${invite.name}'s invite`);
  return Boolean(invite);
}

export type InviteLookup =
  | { state: "invalid" }
  | { state: "expired"; couple: string }
  | {
      state: "open";
      inviteId: string;
      email: string;
      name: string;
      couple: string;
      inviterName: string;
      dates: { startDate: Date; endDate: Date; timezone: string; city: string };
      expiresOn: string;
    };

/** What the join page and `GET /invites/{token}` show. Wrong, used and revoked links look the same. */
export async function lookupInvite(token: string): Promise<InviteLookup> {
  if (!token || token.length > 200) return { state: "invalid" };
  await connectDb();
  const invite = await WorkspaceInvite.findOne({ tokenHash: hashToken(token), status: "pending" }).lean();
  if (!invite) return { state: "invalid" };
  const wedding = await Wedding.findById(invite.weddingId).lean();
  if (!wedding) return { state: "invalid" };
  const couple = coupleOf(wedding);
  if (invite.expiresAt.getTime() <= Date.now()) return { state: "expired", couple };
  const inviter = await User.findById(invite.invitedBy, { name: 1 }).lean();
  const timezone = wedding.timezone ?? "Asia/Kolkata";
  return {
    state: "open",
    inviteId: String(invite._id),
    email: invite.email,
    name: invite.name,
    couple,
    inviterName: inviter?.name.split(/\s+/)[0] ?? couple,
    dates: { startDate: wedding.startDate, endDate: wedding.endDate, timezone, city: wedding.venue?.city ?? "" },
    expiresOn: shortDate(invite.expiresAt, timezone),
  };
}

export type AcceptResult =
  | { ok: true; weddingId: string }
  | { ok: false; status: 403 | 410; code: "wrong_account" | "invite_gone"; message: string };

/**
 * Accepts an invite for the signed-in user (API 3.3). The account's email must match the
 * invite, so a forwarded link can't be used by someone else. Joins as a member, always.
 * Accepting again (double click, second tab) is a no-op success.
 */
export async function acceptInvite(token: string, user: PublicUser): Promise<AcceptResult> {
  const gone = { ok: false, status: 410, code: "invite_gone", message: "This invite has expired or was withdrawn" } as const;
  if (!token || token.length > 200) return gone;
  await connectDb();
  const invite = await WorkspaceInvite.findOne({ tokenHash: hashToken(token) });
  if (!invite) return gone;

  if (invite.status === "accepted" && String(invite.acceptedBy) === user.id) {
    // A repeat accept is fine, but only while they are still in (not after being removed or leaving).
    const still = await WorkspaceMember.exists({ weddingId: invite.weddingId, userId: user.id });
    return still ? { ok: true, weddingId: String(invite.weddingId) } : gone;
  }
  if (invite.status !== "pending" || invite.expiresAt.getTime() <= Date.now()) return gone;
  if (invite.email !== user.email.toLowerCase()) {
    return { ok: false, status: 403, code: "wrong_account", message: `This invite is for ${invite.email}` };
  }

  const already = await WorkspaceMember.exists({ weddingId: invite.weddingId, userId: user.id });
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      if (!already) {
        await WorkspaceMember.create(
          [{ weddingId: invite.weddingId, userId: user.id, role: "member", invitedBy: invite.invitedBy, joinedAt: new Date() }],
          { session },
        );
      }
      // Only flips the invite while it is still pending with this link, so a resend or withdraw in between wins.
      const flipped = await WorkspaceInvite.updateOne(
        { _id: invite._id, tokenHash: invite.tokenHash, status: "pending", expiresAt: { $gt: new Date() } },
        { $set: { status: "accepted", acceptedBy: user.id, acceptedAt: new Date() } },
        { session },
      );
      if (flipped.modifiedCount !== 1) throw new InviteChanged();
      await ActivityLog.create(
        [
          {
            weddingId: invite.weddingId,
            actor: { kind: "user", userId: user.id, name: user.name },
            module: "members",
            action: "joined",
            target: { kind: "user", id: user.id, label: user.name },
            summary: `${user.name} joined as a member`,
          },
        ],
        { session },
      );
    });
  } catch (err) {
    if (err instanceof InviteChanged) return gone;
    // Already a member (simultaneous accept): treat as success.
    if ((err as { code?: number }).code === 11000) return { ok: true, weddingId: String(invite.weddingId) };
    throw err;
  } finally {
    await session.endSession();
  }
  return { ok: true, weddingId: String(invite.weddingId) };
}

class InviteChanged extends Error {}

/** One daily email budget per wedding, shared by invites and resends (ERD 7.3 free-tier cap). */
export const inviteEmailBudget = (weddingId: string) => ({
  key: `invites:email:wedding:${weddingId}`,
  limit: 30,
  windowSeconds: 86_400,
});
