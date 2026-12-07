/** Overview until the dashboard feature is built: the wedding, days to go, and a way into Members. Server-only. */
import { connection } from "next/server";
import { can } from "@/lib/permissions";
import { routes } from "@/lib/routes";
import { OverviewPlaceholder } from "@/presentation/dashboard/OverviewPlaceholder";
import { countdownText } from "../shared/countdown";
import { formatDateRange } from "../onboarding/format";
import { DashboardFrameContainer, loadDashboard } from "./DashboardFrameContainer";

export async function DashboardPlaceholderContainer() {
  await connection(); // per request: uses the session and today's date
  const context = await loadDashboard();
  const { wedding } = context;
  const where = [wedding.venue.name, wedding.venue.city].filter(Boolean).join(", ");

  return (
    <DashboardFrameContainer context={context} active="overview">
      <OverviewPlaceholder
        title={wedding.name}
        meta={[formatDateRange(wedding.startDate, wedding.endDate), where].filter(Boolean).join(" · ")}
        countdown={countdownText(wedding.daysToGo)}
        body="The full overview (events, tasks, guests and budget at a glance) is the next feature being built."
        link={{
          href: routes.members,
          label: can(wedding.role, "members", "invite") ? "Invite your family and planner" : "See who's planning",
        }}
      />
    </DashboardFrameContainer>
  );
}
