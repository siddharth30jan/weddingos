import type { NextRequest } from "next/server";
import { requireWeddingAccess } from "@/server/weddings/access";
import { deleteAllocation, updateAllocation } from "@/server/budget/budget";
import { budgetWriteLimited, writeResponse } from "@/server/budget/http";
import { allocationPatchSchema } from "@/server/budget/schemas";
import { crossSiteBlocked, fail, noContent, parseJsonBody, serverError } from "@/server/http/respond";

type Ctx = { params: Promise<{ weddingId: string; allocationId: string }> };

/** PATCH …/budget/allocations/{allocationId} (API 8). Last write wins: an allocation is one number. */
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { weddingId, allocationId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "budget", "edit");
    if (gate.response) return gate.response;
    const body = await parseJsonBody(request, allocationPatchSchema);
    if (body.response) return body.response;
    const limited = await budgetWriteLimited(weddingId);
    if (limited) return limited;
    return writeResponse(await updateAllocation(gate.access.wedding, gate.access.user, allocationId, body.data), "allocation", "Allocation not found");
  } catch (err) {
    return serverError(err, "allocations:update");
  }
}

/** DELETE …/budget/allocations/{allocationId} (API 8). */
export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { weddingId, allocationId } = await params;
  try {
    const blocked = crossSiteBlocked(request);
    if (blocked) return blocked;
    const gate = await requireWeddingAccess(request, weddingId, "budget", "edit");
    if (gate.response) return gate.response;
    const limited = await budgetWriteLimited(weddingId);
    if (limited) return limited;
    return (await deleteAllocation(gate.access.wedding, gate.access.user, allocationId)) ? noContent() : fail(404, "not_found", "Allocation not found");
  } catch (err) {
    return serverError(err, "allocations:delete");
  }
}
