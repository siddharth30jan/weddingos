import { connection, type NextRequest } from "next/server";
import { requireWeddingAccess } from "@/server/weddings/access";
import { updateHouseholdSchema } from "@/server/guests/schemas";
import { deleteHousehold, householdOf, updateHousehold } from "@/server/guests/households";
import { guestWriteLimited, householdNotFound, householdResponse } from "@/server/guests/http";
import { crossSiteBlocked, noContent, ok, parseJsonBody, serverError } from "@/server/http/respond";

type Ctx = { params: Promise<{ weddingId: string; householdId: string }> };

/** GET …/households/{householdId} (API 6.1): the household with its people and their answers. */
export async function GET(request: NextRequest, { params }: Ctx) {
  await connection(); // per request: reads the session cookie
  const { weddingId, householdId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "guests", "view");
    if (gate.response) return gate.response;
    const household = await householdOf(gate.access.wedding, householdId);
    return household ? ok({ household }) : householdNotFound();
  } catch (err) {
    return serverError(err, "households:get");
  }
}

/** PATCH …/households/{householdId} (API 6.1): name, contact, invited events, notes. Needs `version`. */
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { weddingId, householdId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "guests", "edit");
    if (gate.response) return gate.response;
    const body = await parseJsonBody(request, updateHouseholdSchema);
    if (body.response) return body.response;
    const limited = await guestWriteLimited(weddingId);
    if (limited) return limited;
    return householdResponse(await updateHousehold(gate.access.wedding, gate.access.user, householdId, body.data));
  } catch (err) {
    return serverError(err, "households:update");
  }
}

/** DELETE …/households/{householdId} (API 6.1). Admins only; removes its people too. */
export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { weddingId, householdId } = await params;
  try {
    const blocked = crossSiteBlocked(request);
    if (blocked) return blocked;
    const gate = await requireWeddingAccess(request, weddingId, "guests", "delete");
    if (gate.response) return gate.response;
    const limited = await guestWriteLimited(weddingId);
    if (limited) return limited;
    return (await deleteHousehold(gate.access.wedding, gate.access.user, householdId)) ? noContent() : householdNotFound();
  } catch (err) {
    return serverError(err, "households:delete");
  }
}
