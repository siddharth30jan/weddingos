import type { NextRequest } from "next/server";
import { requireWeddingAccess } from "@/server/weddings/access";
import { weddingRsvpSchema } from "@/server/guests/schemas";
import { setRsvpDeadline } from "@/server/guests/households";
import { guestWriteLimited } from "@/server/guests/http";
import { fail, noContent, parseJsonBody, serverError } from "@/server/http/respond";

type Ctx = { params: Promise<{ weddingId: string }> };

/**
 * PATCH /api/v1/weddings/{weddingId} (API 3.1). Admins only. For now it sets the RSVP deadline
 * (`{ rsvpDeadline: "2027-01-31" | null }`); the other settings arrive with the Settings page.
 */
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { weddingId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "settings", "edit");
    if (gate.response) return gate.response;
    const body = await parseJsonBody(request, weddingRsvpSchema);
    if (body.response) return body.response;
    const limited = await guestWriteLimited(weddingId);
    if (limited) return limited;
    const problem = await setRsvpDeadline(gate.access.wedding, gate.access.user, body.data.rsvpDeadline);
    if (problem) return fail(422, "validation_error", "Some fields need attention", { details: { [problem.field]: problem.message } });
    return noContent();
  } catch (err) {
    return serverError(err, "weddings:update");
  }
}
