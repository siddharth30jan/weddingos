/** Overview until the full dashboard is built: the wedding, days to go, Members, and upcoming events. Server-only. */
import { connection } from "next/server";
import { can } from "@/lib/permissions";
import { eventRoute, routes } from "@/lib/routes";
import { upcomingEventsOf } from "@/server/events/events";
import { OverviewPlaceholder } from "@/presentation/dashboard/OverviewPlaceholder";
import { UpcomingEventsCard } from "@/presentation/events/UpcomingEventsCard";
import { toneAt } from "../events/cards";
import { eventsCopy } from "../events/eventsContent";
import { countdownText } from "../shared/countdown";
import { formatDateRange } from "../shared/dates";
import { DashboardFrameContainer, loadDashboard } from "./DashboardFrameContainer";

export async function DashboardPlaceholderContainer() {
  await connection(); // per request: uses the session and today's date
  const context = await loadDashboard();
  const { wedding } = context;
  const where = [wedding.venue.name, wedding.venue.city].filter(Boolean).join(", ");
  const upcoming = await upcomingEventsOf(wedding.id, wedding.timezone);
  const o = eventsCopy.overview;
  const canAdd = can(wedding.role, "events", "create");

  return (
    <DashboardFrameContainer context={context} active="overview">
      <OverviewPlaceholder
        title={wedding.name}
        meta={[formatDateRange(wedding.startDate, wedding.endDate), where].filter(Boolean).join(" · ")}
        countdown={countdownText(wedding.daysToGo)}
        body="Tasks, guests and the budget will join this overview as those sections are built."
        link={{
          href: routes.members,
          label: can(wedding.role, "members", "invite") ? "Invite your family and planner" : "See who's planning",
        }}
      >
        <UpcomingEventsCard
          title={o.title}
          link={upcoming.total ? { href: routes.timeline, label: o.link } : undefined}
          rows={upcoming.events.map((e, i) => ({
            id: e.id,
            href: eventRoute(e.id),
            month: e.display.badge.month,
            day: e.display.badge.day,
            dateLabel: e.display.day,
            name: e.name,
            meta: [e.display.startLabel, e.venue.name].filter(Boolean).join(" · "),
            tone: toneAt(i),
          }))}
          empty={
            upcoming.total
              ? { body: o.allPast, link: { href: routes.events, label: o.allPastLink } }
              : { body: o.empty, link: { href: routes.events, label: canAdd ? o.emptyLink : eventsCopy.title } }
          }
        />
      </OverviewPlaceholder>
    </DashboardFrameContainer>
  );
}
