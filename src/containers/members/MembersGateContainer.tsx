/** Server side of /dashboard/members: loads the people and (for admins) the open invites. */
import { connection } from "next/server";
import { can } from "@/lib/permissions";
import { membersOf, pendingInvitesOf } from "@/server/members/queries";
import { DashboardFrameContainer, loadDashboard } from "../dashboard/DashboardFrameContainer";
import { MembersContainer } from "./MembersContainer";

export async function MembersGateContainer() {
  await connection(); // per request: reads the session
  const context = await loadDashboard();
  const { user, wedding } = context;
  const timeZone = wedding.timezone;
  const canInvite = can(wedding.role, "members", "invite");
  const [members, invites] = await Promise.all([
    membersOf(wedding.id, user.id, timeZone),
    canInvite ? pendingInvitesOf(wedding.id, timeZone) : Promise.resolve([]),
  ]);

  return (
    <DashboardFrameContainer context={context} active="members">
      <MembersContainer weddingId={wedding.id} role={wedding.role} initial={{ members, invites, you: { role: wedding.role } }} />
    </DashboardFrameContainer>
  );
}
