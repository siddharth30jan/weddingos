/** Server side of /dashboard/events/[eventId]: the event, read directly, or a "not here" page. */
import { connection } from "next/server";
import { routes } from "@/lib/routes";
import { eventOf } from "@/server/events/events";
import { eventTasksOf } from "@/server/tasks/tasks";
import { EventNotFound } from "@/presentation/events/EventNotFound";
import { DashboardFrameContainer, loadDashboard } from "../dashboard/DashboardFrameContainer";
import { EventContainer } from "./EventContainer";
import { eventsCopy as c } from "./eventsContent";

export async function EventGateContainer({
  params,
  searchParams,
}: {
  params: Promise<{ eventId: string }>;
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  await connection(); // per request: reads the session
  const context = await loadDashboard();
  const { wedding } = context;
  const [{ eventId }, { tab }] = await Promise.all([params, searchParams]);
  const [event, tasks] = await Promise.all([
    eventOf(wedding.id, eventId, wedding.timezone),
    eventTasksOf(wedding.id, eventId, wedding.timezone),
  ]);

  return (
    <DashboardFrameContainer context={context} active="events">
      {event ? (
        <EventContainer
          weddingId={wedding.id}
          role={wedding.role}
          tab={tab === "schedule" || tab === "tasks" ? tab : "overview"}
          initial={event}
          initialTasks={tasks}
        />
      ) : (
        <EventNotFound title={c.event.notFound.title} body={c.event.notFound.body} link={{ href: routes.events, label: c.event.notFound.link }} />
      )}
    </DashboardFrameContainer>
  );
}
