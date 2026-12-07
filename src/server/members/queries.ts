import "server-only";
import type { Types } from "mongoose";
import type { Role } from "@/lib/permissions";
import { connectDb } from "../db/connect";
import { User } from "../models/User";
import { WorkspaceInvite } from "../models/WorkspaceInvite";
import { WorkspaceMember } from "../models/WorkspaceMember";

/** "3 Dec" in the wedding's time zone. Dates are formatted here so the browser does no date maths. */
export function shortDate(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone }).format(date);
}

export interface PublicMember {
  id: string;
  name: string;
  email: string;
  role: Role;
  /** Owners only: which partner. */
  partnerRole: "bride" | "groom" | null;
  joinedOn: string;
  isYou: boolean;
}

export interface PublicInvite {
  id: string;
  name: string;
  email: string;
  role: "member";
  invitedOn: string;
  expiresOn: string;
  expired: boolean;
}

/** Everyone in the wedding: owners first (bride, then groom), then members by join date. */
export async function membersOf(
  weddingId: Types.ObjectId | string,
  viewerId: string,
  timeZone: string,
): Promise<PublicMember[]> {
  await connectDb();
  const memberships = await WorkspaceMember.find({ weddingId }).sort({ joinedAt: 1 }).lean();
  const users = await User.find({ _id: { $in: memberships.map((m) => m.userId) } }, { name: 1, email: 1 }).lean();
  const byId = new Map(users.map((u) => [String(u._id), u]));
  const rank = (m: (typeof memberships)[number]) =>
    m.role === "owner" ? (m.partnerRole === "bride" ? 0 : 1) : 2;

  return memberships
    .flatMap((m) => {
      const u = byId.get(String(m.userId));
      if (!u) return [];
      return [
        {
          sort: rank(m),
          member: {
            id: String(m._id),
            name: u.name,
            email: u.email,
            role: m.role as Role,
            partnerRole: m.partnerRole === "bride" || m.partnerRole === "groom" ? m.partnerRole : null,
            joinedOn: shortDate(m.joinedAt ?? m.createdAt, timeZone),
            isYou: String(m.userId) === viewerId,
          },
        },
      ];
    })
    .sort((a, b) => a.sort - b.sort)
    .map((x) => x.member);
}

/** Open invites, newest first. Expired ones stay listed so they can be sent again. */
export async function pendingInvitesOf(weddingId: Types.ObjectId | string, timeZone: string): Promise<PublicInvite[]> {
  await connectDb();
  const now = Date.now();
  const invites = await WorkspaceInvite.find({ weddingId, status: "pending" }).sort({ sentAt: -1 }).lean();
  return invites.map((i) => toPublicInvite(i, timeZone, now));
}

export function toPublicInvite(
  i: { _id: unknown; name: string; email: string; sentAt: Date; expiresAt: Date },
  timeZone: string,
  now = Date.now(),
): PublicInvite {
  return {
    id: String(i._id),
    name: i.name,
    email: i.email,
    role: "member",
    invitedOn: shortDate(i.sentAt, timeZone),
    expiresOn: shortDate(i.expiresAt, timeZone),
    expired: i.expiresAt.getTime() <= now,
  };
}
