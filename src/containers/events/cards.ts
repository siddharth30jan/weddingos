/** Events from the API → what the list, timeline and overview card show. */
import { eventRoute } from "@/lib/routes";
import type { EventCardData, EventDayGroup } from "@/presentation/events/types";
import type { WeddingEvent } from "@/services/events";
import { eventsCopy as c } from "./eventsContent";

const TONES: EventCardData["tone"][] = ["sage", "sand", "blush", "olive"];

export const toneAt = (i: number) => TONES[i % TONES.length];

export function toCard(e: WeddingEvent, i: number): EventCardData {
  return {
    id: e.id,
    href: eventRoute(e.id),
    openLabel: c.open,
    openAriaLabel: c.openAria(e.name),
    name: e.name,
    clock: e.display.clock,
    period: e.display.period,
    meta: [e.venue.name, e.display.timeRange].filter(Boolean).join(" · "),
    timeRange: e.display.timeRange,
    place: [e.venue.name, e.venue.address].filter(Boolean).join(", "),
    description: e.description,
    tone: toneAt(i),
    schedule: e.schedule.map((s) => ({ id: s.id, time: s.fullLabel, title: s.title })),
  };
}

/** Events are already in time order; this splits them by calendar day. */
export function groupByDay(events: WeddingEvent[]): EventDayGroup[] {
  const groups: EventDayGroup[] = [];
  events.forEach((e, i) => {
    const last = groups[groups.length - 1];
    const card = toCard(e, i);
    if (last && last.day === e.display.day) last.events.push(card);
    else groups.push({ day: e.display.day, events: [card] });
  });
  return groups;
}
