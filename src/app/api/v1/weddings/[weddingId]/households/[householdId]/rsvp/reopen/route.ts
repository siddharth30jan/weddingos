import type { NextRequest } from "next/server";
import { requireWeddingAccess } from "@/server/weddings/access";
import { versionSchema } from "@/server/guests/schemas";
import { reopenRsvp } from "@/server/guests/households";
import { guestWriteLimited, householdResponse } from "@/server/guests/http";
import { parseJsonBody, serverError } from "@/server/http/respond";

type Ctx = { params: Promise<{ weddingId: string; householdId: string }> };

/** POST …/households/{householdId}/rsvp/reopen (API 6.1): this family may change their RSVP after the deadline. */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { weddingId, householdId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "guests", "edit");
    if (gate.response) return gate.response;
    const body = await parseJsonBody(request, versionSchema);
    if (body.response) return body.response;
    const limited = await guestWriteLimited(weddingId);
    if (limited) return limited;
    return householdResponse(await reopenRsvp(gate.access.wedding, gate.access.user, householdId, body.data.version));
  } catch (err) {
    return serverError(err, "households:reopen");
  }
}
