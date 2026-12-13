import "server-only";
import { MAX_GUESTS_PER_HOUSEHOLD } from "@/lib/guestRules";
import { hitAll } from "../auth/rateLimit";
import { fail, ok } from "../http/respond";
import { guestWriteBudget, type GuestWriteResult } from "./households";

export const householdNotFound = () => fail(404, "not_found", "Household not found");

/** 429 when the wedding has made too many guest-list changes today, else null. */
export async function guestWriteLimited(weddingId: string) {
  const wait = await hitAll([guestWriteBudget(weddingId)]);
  return wait ? fail(429, "rate_limited", "Too many changes today", { headers: { "Retry-After": String(wait) } }) : null;
}

/** The response for any change to a household or its people. */
export function householdResponse(result: GuestWriteResult | { status: "still_open" }, extra: Record<string, unknown> = {}) {
  switch (result.status) {
    case "still_open":
      return fail(409, "rsvp_open", "RSVPs are still open for this family");
    case "updated":
      return ok({ household: result.household, ...extra });
    case "not_found":
      return householdNotFound();
    case "guest_not_found":
      return fail(404, "guest_not_found", "That person isn't in this family any more");
    case "primary":
      return fail(409, "primary_guest", "The main contact can't be removed");
    case "too_many":
      return fail(409, "too_many_guests", `A family can have up to ${MAX_GUESTS_PER_HOUSEHOLD} people`);
    case "conflict":
      return fail(409, "edited_elsewhere", "Someone else just changed this household");
    case "invalid":
      return fail(422, "validation_error", "Some fields need attention", { details: { [result.problem.field]: result.problem.message } });
  }
}
