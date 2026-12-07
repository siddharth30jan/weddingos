import { isValidObjectId } from "mongoose";
import type { NextRequest } from "next/server";
import { requireWeddingAccess } from "@/server/weddings/access";
import { withdrawInvite } from "@/server/members/invites";
import { crossSiteBlocked, fail, noContent, serverError } from "@/server/http/respond";

type Ctx = { params: Promise<{ weddingId: string; inviteId: string }> };

/** DELETE /api/v1/weddings/{weddingId}/invites/{inviteId} (API 3.3): withdraw an invite. Its link stops working. */
export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { weddingId, inviteId } = await params;
  try {
    const blocked = crossSiteBlocked(request);
    if (blocked) return blocked;
    const gate = await requireWeddingAccess(request, weddingId, "members", "invite");
    if (gate.response) return gate.response;

    if (!isValidObjectId(inviteId)) return fail(404, "not_found", "Invite not found");
    const withdrawn = await withdrawInvite(inviteId, gate.access.wedding, gate.access.user);
    if (!withdrawn) return fail(404, "not_found", "Invite not found");
    return noContent();
  } catch (err) {
    return serverError(err, "invites:revoke");
  }
}
