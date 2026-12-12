import { isValidObjectId } from "mongoose";
import type { NextRequest } from "next/server";
import { requireWeddingAccess } from "@/server/weddings/access";
import { WorkspaceMember } from "@/server/models/WorkspaceMember";
import { ActivityLog } from "@/server/models/ActivityLog";
import { User } from "@/server/models/User";
import { unassignFromWedding } from "@/server/tasks/unassign";
import { crossSiteBlocked, fail, noContent, serverError } from "@/server/http/respond";

type Ctx = { params: Promise<{ weddingId: string; memberId: string }> };

/** DELETE /api/v1/weddings/{weddingId}/members/{memberId} (API 3.2): admins remove a member. Admins can't be removed. */
export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { weddingId, memberId } = await params;
  try {
    const blocked = crossSiteBlocked(request);
    if (blocked) return blocked;
    const gate = await requireWeddingAccess(request, weddingId, "members", "remove");
    if (gate.response) return gate.response;
    const { access } = gate;

    if (!isValidObjectId(memberId)) return fail(404, "not_found", "Member not found");
    const target = await WorkspaceMember.findOne({ _id: memberId, weddingId: access.wedding._id }).lean();
    if (!target) return fail(404, "not_found", "Member not found");
    if (target.role === "owner") return fail(403, "cannot_remove_admin", "The bride and groom can't be removed");

    const removed = await WorkspaceMember.deleteOne({ _id: target._id, role: "member" });
    if (removed.deletedCount === 1) {
      await unassignFromWedding(access.wedding._id, target.userId);
      const person = await User.findById(target.userId, { name: 1 }).lean();
      await ActivityLog.create({
        weddingId: access.wedding._id,
        actor: { kind: "user", userId: access.user.id, name: access.user.name },
        module: "members",
        action: "removed",
        target: { kind: "user", id: target.userId, label: person?.name ?? "A member" },
        summary: `${access.user.name} removed ${person?.name ?? "a member"}`,
      });
    }
    return noContent();
  } catch (err) {
    return serverError(err, "members:remove");
  }
}
