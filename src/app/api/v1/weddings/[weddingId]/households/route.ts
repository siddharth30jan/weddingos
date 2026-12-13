import { connection, type NextRequest } from "next/server";
import { MAX_HOUSEHOLDS } from "@/lib/guestRules";
import { requireWeddingAccess } from "@/server/weddings/access";
import { createHouseholdSchema, listQuerySchema } from "@/server/guests/schemas";
import { createHousehold, listHouseholds } from "@/server/guests/households";
import { guestWriteLimited } from "@/server/guests/http";
import { fail, ok, parseJsonBody, serverError } from "@/server/http/respond";

type Ctx = { params: Promise<{ weddingId: string }> };

/**
 * GET /api/v1/weddings/{weddingId}/households (API 6.1): one page of households, filtered by
 * `rsvpStatus`, `eventId` and `search`, with the per-event totals and the wedding's events.
 */
export async function GET(request: NextRequest, { params }: Ctx) {
  await connection(); // per request: reads the session cookie
  const { weddingId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "guests", "view");
    if (gate.response) return gate.response;
    const query = listQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
    if (!query.success) return fail(422, "validation_error", "Check the filters");
    return ok(await listHouseholds(gate.access.wedding, query.data));
  } catch (err) {
    return serverError(err, "households:list");
  }
}

/**
 * POST …/households (API 6.1): a household, its main contact and its private link; the invitation
 * is emailed straight away (PRD 8.3). 201 `{ household, link, invitation: { sent, reason? } }`.
 */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { weddingId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "guests", "create");
    if (gate.response) return gate.response;
    const body = await parseJsonBody(request, createHouseholdSchema);
    if (body.response) return body.response;
    const limited = await guestWriteLimited(weddingId);
    if (limited) return limited;
    const result = await createHousehold(gate.access.wedding, gate.access.user, body.data);
    if (result.status === "invalid") {
      return fail(422, "validation_error", "Some fields need attention", { details: { [result.problem.field]: result.problem.message } });
    }
    if (result.status === "too_many") return fail(409, "too_many_households", `A wedding can have up to ${MAX_HOUSEHOLDS} households`);
    return ok({ household: result.household, link: result.link, invitation: result.invitation }, 201);
  } catch (err) {
    return serverError(err, "households:create");
  }
}
