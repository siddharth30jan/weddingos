import { connection, type NextRequest } from "next/server";
import { can } from "@/lib/permissions";
import { requireWeddingAccess } from "@/server/weddings/access";
import { updateTaskSchema } from "@/server/tasks/schemas";
import { deleteTask, taskOf, taskWriteBudget, updateTask } from "@/server/tasks/tasks";
import { hitAll } from "@/server/auth/rateLimit";
import { crossSiteBlocked, fail, noContent, ok, parseJsonBody, serverError } from "@/server/http/respond";

type Ctx = { params: Promise<{ weddingId: string; taskId: string }> };

const notFound = () => fail(404, "not_found", "Task not found");
const rateLimited = (wait: number) => fail(429, "rate_limited", "Too many changes today", { headers: { "Retry-After": String(wait) } });

/** GET /api/v1/weddings/{weddingId}/tasks/{taskId} (API 5): one task with its history. */
export async function GET(request: NextRequest, { params }: Ctx) {
  await connection(); // per request: reads the session cookie
  const { weddingId, taskId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "tasks", "view");
    if (gate.response) return gate.response;
    const { wedding } = gate.access;
    const task = await taskOf(wedding._id, taskId, wedding.timezone ?? "Asia/Kolkata");
    return task ? ok({ task }) : notFound();
  } catch (err) {
    return serverError(err, "tasks:get");
  }
}

/**
 * PATCH /api/v1/weddings/{weddingId}/tasks/{taskId} (API 5). Admins and members; changing the
 * assignee is admins only (403). Requires the `version` from the last read (409 `edited_elsewhere`).
 */
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { weddingId, taskId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "tasks", "edit");
    if (gate.response) return gate.response;
    const { access } = gate;

    const body = await parseJsonBody(request, updateTaskSchema);
    if (body.response) return body.response;

    const wait = await hitAll([taskWriteBudget(weddingId)]);
    if (wait) return rateLimited(wait);

    const result = await updateTask(access.wedding, access.user, taskId, body.data, can(access.role, "tasks", "assign"));
    switch (result.status) {
      case "updated":
        return ok({ task: result.task, emailSent: result.emailSent });
      case "not_found":
        return notFound();
      case "conflict":
        return fail(409, "edited_elsewhere", "Someone else just changed this task");
      case "forbidden":
        return fail(403, "assign_forbidden", "Only the bride and groom can assign tasks");
      case "invalid":
        return fail(422, "validation_error", "Some fields need attention", { details: { [result.problem.field]: result.problem.message } });
    }
  } catch (err) {
    return serverError(err, "tasks:update");
  }
}

/** DELETE /api/v1/weddings/{weddingId}/tasks/{taskId} (API 5). Admins only. */
export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { weddingId, taskId } = await params;
  try {
    const blocked = crossSiteBlocked(request);
    if (blocked) return blocked;
    const gate = await requireWeddingAccess(request, weddingId, "tasks", "delete");
    if (gate.response) return gate.response;
    const wait = await hitAll([taskWriteBudget(weddingId)]);
    if (wait) return rateLimited(wait);
    return (await deleteTask(gate.access.wedding, gate.access.user, taskId)) ? noContent() : notFound();
  } catch (err) {
    return serverError(err, "tasks:delete");
  }
}
