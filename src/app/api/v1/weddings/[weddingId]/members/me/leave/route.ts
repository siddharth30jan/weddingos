import type { NextRequest } from "next/server";
import { requireWeddingAccess } from "@/server/weddings/access";
import { WorkspaceMember } from "@/server/models/WorkspaceMember";
import { ActivityLog } from "@/server/models/ActivityLog";
import { crossSiteBlocked, fail, noContent, serverError } from "@/server/http/respond";
import { can } from "@/lib/permissions";
import { unassignFromWedding } from "@/server/tasks/unassign";

type Ctx = { params: Promise<{ weddingId: string }> };

/** POST /api/v1/weddings/{weddingId}/members/me/leave (API 3.2): a member leaves. The bride and groom can't. */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { weddingId } = await params;
  try {
    const blocked = crossSiteBlocked(request);
    if (blocked) return blocked;
    const gate = await requireWeddingAccess(request, weddingId, "members", "view");
    if (gate.response) return gate.response;
    const { access } = gate;
    if (!can(access.role, "settings", "leave")) {
      return fail(403, "admins_cannot_leave", "The bride and groom can't leave their own wedding");
    }

    const left = await WorkspaceMember.deleteOne({ _id: access.membershipId, role: "member" });
    if (left.deletedCount === 1) {
      await unassignFromWedding(access.wedding._id, access.user.id);
      await ActivityLog.create({
        weddingId: access.wedding._id,
        actor: { kind: "user", userId: access.user.id, name: access.user.name },
        module: "members",
        action: "left",
        target: { kind: "user", id: access.user.id, label: access.user.name },
        summary: `${access.user.name} left the wedding`,
      });
    }
    return noContent();
  } catch (err) {
    return serverError(err, "members:leave");
  }
}
