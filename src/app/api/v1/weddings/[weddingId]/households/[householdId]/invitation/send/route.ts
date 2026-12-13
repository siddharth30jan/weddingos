import type { NextRequest } from "next/server";
import { can } from "@/lib/permissions";
import { requireWeddingAccess } from "@/server/weddings/access";
import { resendInvitation } from "@/server/guests/households";
import { guestWriteLimited, householdNotFound } from "@/server/guests/http";
import { crossSiteBlocked, fail, ok, serverError } from "@/server/http/respond";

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
    const result = await resendInvitation(gate.access.wedding, gate.access.user, householdId, can(gate.access.role, "guests", "remind"));
    if (!result) return householdNotFound();
    if (result.status === "reminder_owner_only") {
      return fail(403, "reminder_owner_only", "They already have it. Only the bride and groom can send it again as a reminder");
    }
    return ok({ invitation: result.invitation, household: result.household });
  } catch (err) {
    return serverError(err, "households:invite");
  }
}
