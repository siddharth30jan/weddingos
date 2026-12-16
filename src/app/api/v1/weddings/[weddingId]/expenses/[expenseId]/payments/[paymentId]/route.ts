import type { NextRequest } from "next/server";
import { requireWeddingAccess } from "@/server/weddings/access";
import { removePayment } from "@/server/budget/budget";
import { budgetWriteLimited, writeResponse } from "@/server/budget/http";
import { crossSiteBlocked, fail, serverError } from "@/server/http/respond";

type Ctx = { params: Promise<{ weddingId: string; expenseId: string; paymentId: string }> };

/** DELETE …/expenses/{expenseId}/payments/{paymentId}?version=… (API 8). 200 `{ expense }`. */
export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { weddingId, expenseId, paymentId } = await params;
  try {
    const blocked = crossSiteBlocked(request);
    if (blocked) return blocked;
    const gate = await requireWeddingAccess(request, weddingId, "budget", "edit");
    if (gate.response) return gate.response;
    const version = request.nextUrl.searchParams.get("version");
    if (!version) return fail(422, "validation_error", "Reload and try again", { details: { version: "Reload and try again" } });
    const limited = await budgetWriteLimited(weddingId);
    if (limited) return limited;
    return writeResponse(await removePayment(gate.access.wedding, gate.access.user, expenseId, paymentId, version), "expense", "Expense not found");
  } catch (err) {
    return serverError(err, "payments:delete");
  }
}
