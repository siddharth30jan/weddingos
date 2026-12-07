import { isValidObjectId } from "mongoose";
import type { NextRequest } from "next/server";
import { requireWeddingAccess } from "@/server/weddings/access";
import { inviteEmailBudget, resendInvite } from "@/server/members/invites";
import { WorkspaceInvite } from "@/server/models/WorkspaceInvite";
import { toPublicInvite } from "@/server/members/queries";
import { hitAll } from "@/server/auth/rateLimit";
import { crossSiteBlocked, fail, ok, serverError } from "@/server/http/respond";

type Ctx = { params: Promise<{ weddingId: string; inviteId: string }> };

/**
 * POST /api/v1/weddings/{weddingId}/invites/{inviteId}/resend (API 3.3): emails a fresh link
 * valid for another 7 days; the previous link stops working. Also used for expired invites.
 */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { weddingId, inviteId } = await params;
  try {
    const blocked = crossSiteBlocked(request);
    if (blocked) return blocked;
    const gate = await requireWeddingAccess(request, weddingId, "members", "invite");
    if (gate.response) return gate.response;
    const { access } = gate;
    if (!isValidObjectId(inviteId)) return fail(404, "not_found", "Invite not found");

    const exists = await WorkspaceInvite.exists({ _id: inviteId, weddingId: access.wedding._id, status: "pending" });
    if (!exists) return fail(404, "not_found", "Invite not found");

    const wait = await hitAll([
      inviteEmailBudget(weddingId),
      { key: `invites:resend:${inviteId}`, limit: 5, windowSeconds: 86_400 },
    ]);
    if (wait) return fail(429, "rate_limited", "Too many invites today", { headers: { "Retry-After": String(wait) } });

    const result = await resendInvite(inviteId, access.wedding, access.user);
    if (!result) return fail(404, "not_found", "Invite not found");
    return ok({ invite: toPublicInvite(result.invite, access.wedding.timezone ?? "Asia/Kolkata"), emailSent: result.emailSent });
  } catch (err) {
    return serverError(err, "invites:resend");
  }
}
