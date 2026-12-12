/** Server side of /dashboard/events: loads the wedding's events directly (no API round trip). */
import { connection } from "next/server";
import { eventsOf } from "@/server/events/events";
import { DashboardFrameContainer, loadDashboard } from "../dashboard/DashboardFrameContainer";
import { EventsContainer } from "./EventsContainer";

type Search = { view?: string | string[]; notice?: string | string[]; name?: string | string[] };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export async function EventsGateContainer({ searchParams }: { searchParams: Promise<Search> }) {
  await connection(); // per request: reads the session
  const context = await loadDashboard();
  const { wedding } = context;
  const { view, notice, name } = await searchParams;
  const kind = one(notice);
  const deletedName = one(name)?.slice(0, 80);
  // After a delete (yours, or someone else's) the event page sends you here with its name.
  const arrived = (kind === "deleted" || kind === "gone") && deletedName ? { kind: kind as "deleted" | "gone", name: deletedName } : undefined;
  const initial = await eventsOf(wedding.id, wedding.timezone);

  return (
    <DashboardFrameContainer context={context} active="events">
      <EventsContainer
        weddingId={wedding.id}
        role={wedding.role}
        view={one(view) === "timeline" ? "timeline" : "list"}
        initial={initial}
        arrived={arrived}
      />
    </DashboardFrameContainer>
  );
}
