import { connection, type NextRequest } from "next/server";
import { requireWeddingAccess } from "@/server/weddings/access";
import { inviteSchema } from "@/server/members/schemas";
import { inviteEmailBudget, sendInvite } from "@/server/members/invites";
import { pendingInvitesOf, toPublicInvite } from "@/server/members/queries";
import { User } from "@/server/models/User";
import { WorkspaceMember } from "@/server/models/WorkspaceMember";
import { WorkspaceInvite } from "@/server/models/WorkspaceInvite";
import { hitAll } from "@/server/auth/rateLimit";
import { fail, ok, parseJsonBody, serverError } from "@/server/http/respond";

type Ctx = { params: Promise<{ weddingId: string }> };

/** GET /api/v1/weddings/{weddingId}/invites (API 3.3): open invites. Admins only. */
export async function GET(request: NextRequest, { params }: Ctx) {
  await connection(); // per request: reads the session cookie
  const { weddingId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "members", "invite");
    if (gate.response) return gate.response;
    const { wedding } = gate.access;
    return ok(await pendingInvitesOf(wedding._id, wedding.timezone ?? "Asia/Kolkata"));
  } catch (err) {
    return serverError(err, "invites:list");
  }
}

const ALREADY_INVITED = "You've already invited this email. Use Resend under Waiting to join.";

const emailError = (code: string, message: string) =>
  fail(409, code, message, { details: { email: message } });

/**
 * POST /api/v1/weddings/{weddingId}/invites (API 3.3, PRD 3.5). Admins only. Body `{ name, email }`.
 * Every invite is for the member role; nothing in the body can change that.
 * 201 `{ invite, emailSent }` · 409 `already_member` / `already_invited` · 429 over the wedding's daily email budget.
 */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { weddingId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "members", "invite");
    if (gate.response) return gate.response;
    const { access } = gate;

    const body = await parseJsonBody(request, inviteSchema);
    if (body.response) return body.response;
    const input = body.data;

    const existingUser = await User.findOne({ email: input.email }, { name: 1 }).lean();
    if (existingUser && (await WorkspaceMember.exists({ weddingId: access.wedding._id, userId: existingUser._id }))) {
      return emailError("already_member", `${existingUser.name} is already in this wedding`);
    }

    const open = await WorkspaceInvite.exists({
      weddingId: access.wedding._id,
      email: input.email,
      status: "pending",
      expiresAt: { $gt: new Date() },
    });
    if (open) return emailError("already_invited", ALREADY_INVITED);

    // One email budget per wedding covers invites and resends (ERD 7.3), counted after the checks above.
    const wait = await hitAll([inviteEmailBudget(weddingId)]);
    if (wait) return fail(429, "rate_limited", "Too many invites today", { headers: { "Retry-After": String(wait) } });

    const result = await sendInvite(access.wedding, access.user, input);
    if (result.status === "already_invited") return emailError("already_invited", ALREADY_INVITED);
    const timeZone = access.wedding.timezone ?? "Asia/Kolkata";
    return ok({ invite: toPublicInvite(result.invite, timeZone), emailSent: result.emailSent }, 201);
  } catch (err) {
    return serverError(err, "invites:create");
  }
}
