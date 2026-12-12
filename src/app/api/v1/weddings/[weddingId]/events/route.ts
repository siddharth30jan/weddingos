import { connection, type NextRequest } from "next/server";
import { MAX_EVENTS } from "@/lib/eventRules";
import { requireWeddingAccess } from "@/server/weddings/access";
import { createEventSchema } from "@/server/events/schemas";
import { createEvent, eventWriteBudget, eventsOf } from "@/server/events/events";
import { hitAll } from "@/server/auth/rateLimit";
import { fail, ok, parseJsonBody, serverError } from "@/server/http/respond";

type Ctx = { params: Promise<{ weddingId: string }> };

/** GET /api/v1/weddings/{weddingId}/events (API 4): every event in time order, with header counts. */
export async function GET(request: NextRequest, { params }: Ctx) {
  await connection(); // per request: reads the session cookie
  const { weddingId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "events", "view");
    if (gate.response) return gate.response;
    const { wedding } = gate.access;
    return ok(await eventsOf(wedding._id, wedding.timezone ?? "Asia/Kolkata"));
  } catch (err) {
    return serverError(err, "events:list");
  }
}

/**
 * POST /api/v1/weddings/{weddingId}/events (API 4, PRD 5). Admins and members.
 * Body `{ name, description, date, startTime, endTime, venue: { name, address } }`, times in the
 * wedding's time zone. 201 `{ event }` · 422 field errors · 409 `too_many_events` · 429.
 */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { weddingId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "events", "create");
    if (gate.response) return gate.response;
    const { access } = gate;

    const body = await parseJsonBody(request, createEventSchema);
    if (body.response) return body.response;

    const wait = await hitAll([eventWriteBudget(weddingId)]);
    if (wait) return fail(429, "rate_limited", "Too many changes today", { headers: { "Retry-After": String(wait) } });

    const result = await createEvent(access.wedding, access.user, body.data);
    if (result.status === "invalid") {
      return fail(422, "validation_error", "Some fields need attention", {
        details: { [result.problem.field]: result.problem.message },
      });
    }
    if (result.status === "too_many") {
      return fail(409, "too_many_events", `A wedding can have up to ${MAX_EVENTS} events`);
    }
    return ok({ event: result.event }, 201);
  } catch (err) {
    return serverError(err, "events:create");
  }
}
