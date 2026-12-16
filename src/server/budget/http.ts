import "server-only";
import { MAX_ALLOCATIONS, MAX_EXPENSES } from "@/lib/budgetRules";
import { hitAll } from "../auth/rateLimit";
import { fail, ok } from "../http/respond";
import { budgetWriteBudget, type WriteResult } from "./budget";

export async function budgetWriteLimited(weddingId: string) {
  const wait = await hitAll([budgetWriteBudget(weddingId)]);
  return wait ? fail(429, "rate_limited", "Too many changes today", { headers: { "Retry-After": String(wait) } }) : null;
}

/** The response for any budget write. `key` names the saved thing in the body (`expense`, `allocation`). */
export function writeResponse<T>(result: WriteResult<T>, key: string, notFound: string, created = false) {
  switch (result.status) {
    case "ok":
      return ok({ [key]: result.value }, created ? 201 : 200);
    case "not_found":
      return fail(404, "not_found", notFound);
    case "conflict":
      return fail(409, "edited_elsewhere", "Someone else just changed this");
    case "too_many":
      return fail(409, key === "expense" ? "too_many_expenses" : "too_many_allocations", key === "expense" ? `Up to ${MAX_EXPENSES} expenses per wedding` : `Up to ${MAX_ALLOCATIONS} allocations per wedding`);
    case "invalid":
      return fail(422, "validation_error", result.problem.message, { details: { [result.problem.field]: result.problem.message } });
  }
}
