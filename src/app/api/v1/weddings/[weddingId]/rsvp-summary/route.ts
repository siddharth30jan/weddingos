import { connection, type NextRequest } from "next/server";
import { requireWeddingAccess } from "@/server/weddings/access";
import { eventsOf, summaryOf } from "@/server/guests/households";
import { ok, serverError } from "@/server/http/respond";

type Ctx = { params: Promise<{ weddingId: string }> };

/** GET /api/v1/weddings/{weddingId}/rsvp-summary (API 6.1, PRD 9.4): households by RSVP state and headcounts per event. */
export async function GET(request: NextRequest, { params }: Ctx) {
  await connection(); // per request: reads the session cookie
  const { weddingId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "guests", "view");
    if (gate.response) return gate.response;
    const { wedding } = gate.access;
    return ok(await summaryOf(wedding._id, await eventsOf(wedding._id, wedding.timezone ?? "Asia/Kolkata")));
  } catch (err) {
    return serverError(err, "rsvp:summary");
  }
}
