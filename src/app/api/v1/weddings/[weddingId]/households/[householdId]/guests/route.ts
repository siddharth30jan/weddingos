import type { NextRequest } from "next/server";
import { requireWeddingAccess } from "@/server/weddings/access";
import { addGuestSchema } from "@/server/guests/schemas";
import { addGuest } from "@/server/guests/households";
import { guestWriteLimited, householdResponse } from "@/server/guests/http";
import { parseJsonBody, serverError } from "@/server/http/respond";

type Ctx = { params: Promise<{ weddingId: string; householdId: string }> };

/** POST …/households/{householdId}/guests (API 6.1): the couple adds someone to a family. */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { weddingId, householdId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "guests", "edit");
    if (gate.response) return gate.response;
    const body = await parseJsonBody(request, addGuestSchema);
    if (body.response) return body.response;
    const limited = await guestWriteLimited(weddingId);
    if (limited) return limited;
    const result = await addGuest(gate.access.wedding, gate.access.user, householdId, body.data);
    return householdResponse(result);
  } catch (err) {
    return serverError(err, "guests:add");
  }
}
