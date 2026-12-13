import type { NextRequest } from "next/server";
import { requireWeddingAccess } from "@/server/weddings/access";
import { versionSchema } from "@/server/guests/schemas";
import { rotateLink } from "@/server/guests/households";
import { guestWriteLimited, householdResponse } from "@/server/guests/http";
import { ok, parseJsonBody, serverError } from "@/server/http/respond";

type Ctx = { params: Promise<{ weddingId: string; householdId: string }> };

/** POST …/invite-link/rotate (API 6.1): a new link, emailed to the family; the old one stops working at once. `{ household, link, invitation }`. */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { weddingId, householdId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "guests", "edit");
    if (gate.response) return gate.response;
    const body = await parseJsonBody(request, versionSchema);
    if (body.response) return body.response;
    const limited = await guestWriteLimited(weddingId);
    if (limited) return limited;
    const result = await rotateLink(gate.access.wedding, gate.access.user, householdId, body.data.version);
    return result.status === "updated" && "link" in result ? ok({ household: result.household, link: result.link, invitation: result.invitation }) : householdResponse(result);
  } catch (err) {
    return serverError(err, "households:rotate");
  }
}
