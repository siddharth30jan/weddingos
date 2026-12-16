import type { NextRequest } from "next/server";
import { requireWeddingAccess } from "@/server/weddings/access";
import { addAllocation } from "@/server/budget/budget";
import { budgetWriteLimited, writeResponse } from "@/server/budget/http";
import { allocationSchema } from "@/server/budget/schemas";
import { parseJsonBody, serverError } from "@/server/http/respond";

type Ctx = { params: Promise<{ weddingId: string }> };

/** POST …/budget/allocations (API 8): `{ category, eventId, amountPaise, notes }`. 201 `{ allocation }`. */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { weddingId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "budget", "edit");
    if (gate.response) return gate.response;
    const body = await parseJsonBody(request, allocationSchema);
    if (body.response) return body.response;
    const limited = await budgetWriteLimited(weddingId);
    if (limited) return limited;
    return writeResponse(await addAllocation(gate.access.wedding, gate.access.user, body.data), "allocation", "Allocation not found", true);
  } catch (err) {
    return serverError(err, "allocations:create");
  }
}
