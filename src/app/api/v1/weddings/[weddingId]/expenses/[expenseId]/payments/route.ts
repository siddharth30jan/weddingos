import type { NextRequest } from "next/server";
import { requireWeddingAccess } from "@/server/weddings/access";
import { addPayment } from "@/server/budget/budget";
import { budgetWriteLimited, writeResponse } from "@/server/budget/http";
import { paymentSchema } from "@/server/budget/schemas";
import { fail, parseJsonBody, serverError } from "@/server/http/respond";
import { todayIn } from "@/server/weddings/dates";

type Ctx = { params: Promise<{ weddingId: string; expenseId: string }> };

/**
 * POST …/expenses/{expenseId}/payments (API 8): `{ version, amountPaise, paidAt, method, note }`.
 * Refused (422) above what is still to pay, or dated after today in the wedding's time zone. 201 `{ expense }`.
 */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { weddingId, expenseId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "budget", "edit");
    if (gate.response) return gate.response;
    const body = await parseJsonBody(request, paymentSchema);
    if (body.response) return body.response;
    if (body.data.paidAt > todayIn(gate.access.wedding.timezone)) {
      return fail(422, "validation_error", "Some fields need attention", { details: { paidAt: "A payment can't be dated in the future" } });
    }
    const limited = await budgetWriteLimited(weddingId);
    if (limited) return limited;
    return writeResponse(await addPayment(gate.access.wedding, gate.access.user, expenseId, body.data), "expense", "Expense not found", true);
  } catch (err) {
    return serverError(err, "payments:create");
  }
}
