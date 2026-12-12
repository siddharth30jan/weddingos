import { connection, type NextRequest } from "next/server";
import { requireWeddingAccess } from "@/server/weddings/access";
import { updateEventSchema } from "@/server/events/schemas";
import { deleteEvent, eventOf, eventWriteBudget, updateEvent } from "@/server/events/events";
import { hitAll } from "@/server/auth/rateLimit";
import { crossSiteBlocked, fail, noContent, ok, parseJsonBody, serverError } from "@/server/http/respond";

type Ctx = { params: Promise<{ weddingId: string; eventId: string }> };

const notFound = () => fail(404, "not_found", "Event not found");
const rateLimited = (wait: number) =>
  fail(429, "rate_limited", "Too many changes today", { headers: { "Retry-After": String(wait) } });

/** GET /api/v1/weddings/{weddingId}/events/{eventId} (API 4). */
export async function GET(request: NextRequest, { params }: Ctx) {
  await connection(); // per request: reads the session cookie
  const { weddingId, eventId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "events", "view");
    if (gate.response) return gate.response;
    const { wedding } = gate.access;
    const event = await eventOf(wedding._id, eventId, wedding.timezone ?? "Asia/Kolkata");
    return event ? ok({ event }) : notFound();
  } catch (err) {
    return serverError(err, "events:get");
  }
}

/**
 * PATCH /api/v1/weddings/{weddingId}/events/{eventId} (API 4). Admins and members.
 * Any event field and/or `schedule: [{ time, title }]`, plus the `version` from the last read.
 * 200 `{ event }` · 409 `edited_elsewhere` when someone saved in between · 404 · 422 · 429.
 */
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { weddingId, eventId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "events", "edit");
    if (gate.response) return gate.response;
    const { access } = gate;

    const body = await parseJsonBody(request, updateEventSchema);
    if (body.response) return body.response;

    const wait = await hitAll([eventWriteBudget(weddingId)]);
    if (wait) return rateLimited(wait);

    const result = await updateEvent(access.wedding, access.user, eventId, body.data);
    switch (result.status) {
      case "updated":
        return ok({ event: result.event });
      case "not_found":
        return notFound();
      case "conflict":
        return fail(409, "edited_elsewhere", "Someone else just changed this event");
      case "invalid":
        return fail(422, "validation_error", "Some fields need attention", {
          details: { [result.problem.field]: result.problem.message },
        });
    }
  } catch (err) {
    return serverError(err, "events:update");
  }
}

/**
 * DELETE /api/v1/weddings/{weddingId}/events/{eventId}?confirm=true (API 4). Admins only.
 * Without `confirm=true` it returns 409 `confirm_required` and deletes nothing.
 */
export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { weddingId, eventId } = await params;
  try {
    const blocked = crossSiteBlocked(request);
    if (blocked) return blocked;
    const gate = await requireWeddingAccess(request, weddingId, "events", "delete");
    if (gate.response) return gate.response;

    if (request.nextUrl.searchParams.get("confirm") !== "true") {
      return fail(409, "confirm_required", "Confirm before deleting an event");
    }
    const wait = await hitAll([eventWriteBudget(weddingId)]);
    if (wait) return rateLimited(wait);

    const deleted = await deleteEvent(gate.access.wedding, gate.access.user, eventId);
    return deleted ? noContent() : notFound();
  } catch (err) {
    return serverError(err, "events:delete");
  }
}
