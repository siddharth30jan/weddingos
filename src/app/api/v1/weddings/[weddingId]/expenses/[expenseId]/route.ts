import { connection, type NextRequest } from "next/server";
import { requireWeddingAccess } from "@/server/weddings/access";
import { deleteExpense, expenseOf, updateExpense } from "@/server/budget/budget";
import { budgetWriteLimited, writeResponse } from "@/server/budget/http";
import { expensePatchSchema } from "@/server/budget/schemas";
import { crossSiteBlocked, fail, noContent, ok, parseJsonBody, serverError } from "@/server/http/respond";

type Ctx = { params: Promise<{ weddingId: string; expenseId: string }> };
const notFound = () => fail(404, "not_found", "Expense not found");

/** GET …/expenses/{expenseId} (API 8): one expense with its payments and what is still to pay. */
export async function GET(request: NextRequest, { params }: Ctx) {
  await connection(); // per request: reads the session cookie
  const { weddingId, expenseId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "budget", "view");
    if (gate.response) return gate.response;
    const expense = await expenseOf(gate.access.wedding, expenseId);
    return expense ? ok({ expense }) : notFound();
  } catch (err) {
    return serverError(err, "expenses:get");
  }
}

/** PATCH …/expenses/{expenseId} (API 8). Needs `version`; 409 `edited_elsewhere` if it changed. */
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { weddingId, expenseId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "budget", "edit");
    if (gate.response) return gate.response;
    const body = await parseJsonBody(request, expensePatchSchema);
    if (body.response) return body.response;
    const limited = await budgetWriteLimited(weddingId);
    if (limited) return limited;
    return writeResponse(await updateExpense(gate.access.wedding, gate.access.user, expenseId, body.data), "expense", "Expense not found");
  } catch (err) {
    return serverError(err, "expenses:update");
  }
}

/** DELETE …/expenses/{expenseId} (API 8), with its payments. */
export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { weddingId, expenseId } = await params;
  try {
    const blocked = crossSiteBlocked(request);
    if (blocked) return blocked;
    const gate = await requireWeddingAccess(request, weddingId, "budget", "edit");
    if (gate.response) return gate.response;
    const limited = await budgetWriteLimited(weddingId);
    if (limited) return limited;
    return (await deleteExpense(gate.access.wedding, gate.access.user, expenseId)) ? noContent() : notFound();
  } catch (err) {
    return serverError(err, "expenses:delete");
  }
}
