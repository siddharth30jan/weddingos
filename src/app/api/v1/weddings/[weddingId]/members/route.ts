import { connection, type NextRequest } from "next/server";
import { requireWeddingAccess } from "@/server/weddings/access";
import { membersOf, pendingInvitesOf } from "@/server/members/queries";
import { ok, serverError } from "@/server/http/respond";
import { can } from "@/lib/permissions";

type Ctx = { params: Promise<{ weddingId: string }> };

/**
 * GET /api/v1/weddings/{weddingId}/members (API 3.2): everyone in the wedding with their role.
 * Admins also get the open invites; members don't see who has been invited.
 */
export async function GET(request: NextRequest, { params }: Ctx) {
  await connection(); // per request: reads the session cookie
  const { weddingId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "members", "view");
    if (gate.response) return gate.response;
    const { access } = gate;
    const timeZone = access.wedding.timezone ?? "Asia/Kolkata";
    const members = await membersOf(access.wedding._id, access.user.id, timeZone);
    const invites = can(access.role, "members", "invite") ? await pendingInvitesOf(access.wedding._id, timeZone) : [];
    return ok({ members, invites, you: { role: access.role } });
  } catch (err) {
    return serverError(err, "members:list");
  }
}
