import type { NextRequest } from "next/server";
import { requireWeddingAccess } from "@/server/weddings/access";
import { updateGuestSchema } from "@/server/guests/schemas";
import { removeGuest, updateGuest } from "@/server/guests/households";
import { guestWriteLimited, householdResponse } from "@/server/guests/http";
import { crossSiteBlocked, fail, parseJsonBody, serverError } from "@/server/http/respond";

type Ctx = { params: Promise<{ weddingId: string; householdId: string; guestId: string }> };

/**
 * PATCH …/guests/{guestId} (API 6.1): rename, notes, or answer for them per event. The couple can
 * do this after the RSVP deadline too. Needs the household's `version`.
 */
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { weddingId, householdId, guestId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "guests", "edit");
    if (gate.response) return gate.response;
    const body = await parseJsonBody(request, updateGuestSchema);
    if (body.response) return body.response;
    const limited = await guestWriteLimited(weddingId);
    if (limited) return limited;
    return householdResponse(await updateGuest(gate.access.wedding, gate.access.user, householdId, guestId, body.data));
  } catch (err) {
    return serverError(err, "guests:update");
  }
}

/** DELETE …/guests/{guestId}?version=… (API 6.1): anyone but the main contact. Answers 200 with the household. */
export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { weddingId, householdId, guestId } = await params;
  try {
    const blocked = crossSiteBlocked(request);
    if (blocked) return blocked;
    const gate = await requireWeddingAccess(request, weddingId, "guests", "edit");
    if (gate.response) return gate.response;
    const version = request.nextUrl.searchParams.get("version");
    if (!version) return fail(422, "validation_error", "Reload and try again", { details: { version: "Reload and try again" } });
    const limited = await guestWriteLimited(weddingId);
    if (limited) return limited;
    return householdResponse(await removeGuest(gate.access.wedding, gate.access.user, householdId, guestId, version));
  } catch (err) {
    return serverError(err, "guests:remove");
  }
}
