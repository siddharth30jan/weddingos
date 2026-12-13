import { connection, type NextRequest } from "next/server";
import { requireWeddingAccess } from "@/server/weddings/access";
import { linkOf } from "@/server/guests/households";
import { householdNotFound } from "@/server/guests/http";
import { ok, serverError } from "@/server/http/respond";

type Ctx = { params: Promise<{ weddingId: string; householdId: string }> };

/** GET …/households/{householdId}/invite-link (API 6.1): the family's link, to copy. `link: null` if it can't be read; make a new one. */
export async function GET(request: NextRequest, { params }: Ctx) {
  await connection(); // per request: reads the session cookie
  const { weddingId, householdId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "guests", "view");
    if (gate.response) return gate.response;
    const found = await linkOf(gate.access.wedding, householdId);
    return found ? ok(found) : householdNotFound();
  } catch (err) {
    return serverError(err, "households:link");
  }
}
