import type { NextRequest } from "next/server";
import { requireWeddingAccess } from "@/server/weddings/access";
import { addExpense } from "@/server/budget/budget";
import { budgetWriteLimited, writeResponse } from "@/server/budget/http";
import { expenseSchema } from "@/server/budget/schemas";
import { parseJsonBody, serverError } from "@/server/http/respond";

type Ctx = { params: Promise<{ weddingId: string }> };

/**
 * POST /api/v1/weddings/{weddingId}/expenses (API 8): `{ title, category, committedPaise, eventId?,
 * estimatedPaise?, actualPaise?, notes? }`; the agreed quote is required. 201 `{ expense }`.
 * The list comes with GET …/budget.
 */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { weddingId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "budget", "edit");
    if (gate.response) return gate.response;
    const body = await parseJsonBody(request, expenseSchema);
    if (body.response) return body.response;
    const limited = await budgetWriteLimited(weddingId);
    if (limited) return limited;
    return writeResponse(await addExpense(gate.access.wedding, gate.access.user, body.data), "expense", "Expense not found", true);
  } catch (err) {
    return serverError(err, "expenses:create");
  }
}
