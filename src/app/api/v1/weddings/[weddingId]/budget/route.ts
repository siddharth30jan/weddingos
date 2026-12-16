import { connection, type NextRequest } from "next/server";
import { requireWeddingAccess } from "@/server/weddings/access";
import { budgetOf, setTotal } from "@/server/budget/budget";
import { budgetWriteLimited } from "@/server/budget/http";
import { totalSchema } from "@/server/budget/schemas";
import { noContent, ok, parseJsonBody, serverError } from "@/server/http/respond";

type Ctx = { params: Promise<{ weddingId: string }> };

/** GET /api/v1/weddings/{weddingId}/budget (API 8): summary, allocations, expenses and events. Bride and groom only. */
export async function GET(request: NextRequest, { params }: Ctx) {
  await connection(); // per request: reads the session cookie
  const { weddingId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "budget", "view");
    if (gate.response) return gate.response;
    return ok(await budgetOf(gate.access.wedding));
  } catch (err) {
    return serverError(err, "budget:get");
  }
}

/** PATCH …/budget: `{ totalPaise: number | null }`, the couple's own total (PRD 10.1). */
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { weddingId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "budget", "edit");
    if (gate.response) return gate.response;
    const body = await parseJsonBody(request, totalSchema);
    if (body.response) return body.response;
    const limited = await budgetWriteLimited(weddingId);
    if (limited) return limited;
    await setTotal(gate.access.wedding, gate.access.user, body.data.totalPaise);
    return noContent();
  } catch (err) {
    return serverError(err, "budget:total");
  }
}
