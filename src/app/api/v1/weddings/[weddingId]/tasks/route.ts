import { connection, type NextRequest } from "next/server";
import { can } from "@/lib/permissions";
import { MAX_TASKS } from "@/lib/taskRules";
import { requireWeddingAccess } from "@/server/weddings/access";
import { createTaskSchema } from "@/server/tasks/schemas";
import { createTask, taskWriteBudget, tasksOf } from "@/server/tasks/tasks";
import { hitAll } from "@/server/auth/rateLimit";
import { fail, ok, parseJsonBody, serverError } from "@/server/http/respond";

type Ctx = { params: Promise<{ weddingId: string }> };

/** GET /api/v1/weddings/{weddingId}/tasks (API 5): every task, the header counts and the filter choices. */
export async function GET(request: NextRequest, { params }: Ctx) {
  await connection(); // per request: reads the session cookie
  const { weddingId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "tasks", "view");
    if (gate.response) return gate.response;
    const { wedding } = gate.access;
    return ok(await tasksOf(wedding._id, wedding.timezone ?? "Asia/Kolkata"));
  } catch (err) {
    return serverError(err, "tasks:list");
  }
}

/**
 * POST /api/v1/weddings/{weddingId}/tasks (API 5, PRD 6). Admins and members; only admins may set
 * an assignee (403 otherwise). 201 `{ task, emailSent? }` · 409 `too_many_tasks` · 422 · 429.
 */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { weddingId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "tasks", "create");
    if (gate.response) return gate.response;
    const { access } = gate;

    const body = await parseJsonBody(request, createTaskSchema);
    if (body.response) return body.response;
    if (body.data.assigneeId && !can(access.role, "tasks", "assign")) {
      return fail(403, "assign_forbidden", "Only the bride and groom can assign tasks");
    }

    const wait = await hitAll([taskWriteBudget(weddingId)]);
    if (wait) return fail(429, "rate_limited", "Too many changes today", { headers: { "Retry-After": String(wait) } });

    const result = await createTask(access.wedding, access.user, body.data);
    if (result.status === "invalid") {
      return fail(422, "validation_error", "Some fields need attention", { details: { [result.problem.field]: result.problem.message } });
    }
    if (result.status === "too_many") return fail(409, "too_many_tasks", `A wedding can have up to ${MAX_TASKS} tasks`);
    return ok({ task: result.task, emailSent: result.emailSent }, 201);
  } catch (err) {
    return serverError(err, "tasks:create");
  }
}
