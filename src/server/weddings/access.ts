import "server-only";
import { isValidObjectId } from "mongoose";
import type { NextRequest } from "next/server";
import { can, type Action, type Module, type Role } from "@/lib/permissions";
import { connectDb } from "../db/connect";
import { SESSION_COOKIE, userForToken, type PublicUser } from "../auth/session";
import { Wedding } from "../models/Wedding";
import { WorkspaceMember } from "../models/WorkspaceMember";
import { fail } from "../http/respond";

export interface WeddingAccess {
  user: PublicUser;
  role: Role;
  membershipId: string;
  wedding: NonNullable<Awaited<ReturnType<typeof loadWedding>>>;
}

const loadWedding = (id: string) => Wedding.findById(id).lean();

/**
 * The front door for every `/weddings/{weddingId}/...` endpoint (ERD 5.3): signed in (401),
 * a member of this wedding (404, so outsiders can't tell it exists), and allowed to do
 * `module.action` (403). Returns the access or the error response to send.
 */
export async function requireWeddingAccess<M extends Module>(
  request: NextRequest,
  weddingId: string,
  module: M,
  action: Action<M>,
): Promise<{ access: WeddingAccess; response?: undefined } | { access?: undefined; response: Response }> {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const user = await userForToken(token);
  if (!user) return { response: fail(401, "not_signed_in", "Sign in to continue") };

  const access = await weddingAccessFor(user, weddingId);
  if (!access) return { response: fail(404, "not_found", "Wedding not found") };
  if (!can(access.role, module, action)) {
    return { response: fail(403, "forbidden", "Only the bride and groom can do that") };
  }
  return { access };
}

/** The user's membership in a wedding, or null if they are not in it (or the id is malformed). */
export async function weddingAccessFor(user: PublicUser, weddingId: string): Promise<WeddingAccess | null> {
  if (!isValidObjectId(weddingId)) return null;
  await connectDb();
  const membership = await WorkspaceMember.findOne({ weddingId, userId: user.id }).lean();
  if (!membership) return null;
  const wedding = await loadWedding(weddingId);
  if (!wedding) return null;
  return { user, role: membership.role as Role, membershipId: String(membership._id), wedding };
}
