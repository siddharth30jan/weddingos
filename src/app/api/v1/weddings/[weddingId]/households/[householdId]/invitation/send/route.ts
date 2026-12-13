import type { NextRequest } from "next/server";
import { requireWeddingAccess } from "@/server/weddings/access";
import { resendInvitation } from "@/server/guests/households";
import { guestWriteLimited, householdNotFound } from "@/server/guests/http";
import { crossSiteBlocked, ok, serverError } from "@/server/http/respond";

type Ctx = { params: Promise<{ weddingId: string; householdId: string }> };

/**
 * POST …/households/{householdId}/invitation/send (API 6.2): email the family their invitation
 * again, with the same link. `{ household, invitation: { sent, reason? } }`.
 */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { weddingId, householdId } = await params;
  try {
    const blocked = crossSiteBlocked(request);
    if (blocked) return blocked;
    const gate = await requireWeddingAccess(request, weddingId, "guests", "send");
    if (gate.response) return gate.response;
    const limited = await guestWriteLimited(weddingId);
    if (limited) return limited;
    const result = await resendInvitation(gate.access.wedding, gate.access.user, householdId);
    return result ? ok(result) : householdNotFound();
  } catch (err) {
    return serverError(err, "households:invite");
  }
}
