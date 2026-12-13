import type { NextRequest } from "next/server";
import { clientIp, hitAll } from "@/server/auth/rateLimit";
import { hashToken } from "@/server/auth/tokens";
import { looksLikeToken } from "@/server/guests/link";
import { rsvpSchema } from "@/server/guests/schemas";
import { submitRsvp } from "@/server/guests/rsvp";
import { fail, ok, parseJsonBody, serverError } from "@/server/http/respond";

type Ctx = { params: Promise<{ token: string }> };

/**
 * PUT /api/v1/public/invitations/{token}/rsvp (API 12.1, PRD 9): the family's whole answer, which
 * replaces the last one. Needs the `version` from the page (409 `edited_elsewhere` if the couple or
 * another family member changed it since); 409 `rsvp_closed` after the deadline unless reopened.
 */
export async function PUT(request: NextRequest, { params }: Ctx) {
  const { token } = await params;
  try {
    // Limits first (per IP always, per link only for something shaped like one), then the body.
    const wait = await hitAll([
      { key: `rsvp:write:ip:${clientIp(request)}`, limit: 60, windowSeconds: 3600 },
      ...(looksLikeToken(token) ? [{ key: `rsvp:write:link:${hashToken(token).slice(0, 32)}`, limit: 30, windowSeconds: 3600 }] : []),
    ]);
    if (wait) return fail(429, "rate_limited", "Too many changes. Please wait a little", { headers: { "Retry-After": String(wait) } });
    if (!looksLikeToken(token)) return fail(404, "link_not_found", "This invitation link doesn't work");
    const body = await parseJsonBody(request, rsvpSchema);
    if (body.response) return body.response;

    const result = await submitRsvp(token, body.data);
    switch (result.status) {
      case "saved":
        return ok({ invitation: result.invitation, emailSent: result.emailSent });
      case "gone":
        return fail(404, "link_not_found", "This invitation link doesn't work");
      case "closed":
        return fail(409, "rsvp_closed", "RSVPs are closed. Please message the couple to make a change");
      case "conflict":
        return fail(409, "edited_elsewhere", "Your family's RSVP was just changed somewhere else");
      case "invalid":
        return fail(422, "validation_error", result.problem.message, { details: { [result.problem.field]: result.problem.message } });
    }
  } catch (err) {
    return serverError(err, "invitation:rsvp");
  }
}
