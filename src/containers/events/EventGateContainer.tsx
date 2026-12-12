/** Server side of /dashboard/events/[eventId]: the event, read directly, or a "not here" page. */
import { connection } from "next/server";
import { routes } from "@/lib/routes";
import { eventOf } from "@/server/events/events";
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
  const event = await eventOf(wedding.id, eventId, wedding.timezone);

  return (
    <DashboardFrameContainer context={context} active="events">
      {event ? (
        <EventContainer weddingId={wedding.id} role={wedding.role} tab={tab === "schedule" ? "schedule" : "overview"} initial={event} />
      ) : (
        <EventNotFound title={c.event.notFound.title} body={c.event.notFound.body} link={{ href: routes.events, label: c.event.notFound.link }} />
      )}
    </DashboardFrameContainer>
  );
}
