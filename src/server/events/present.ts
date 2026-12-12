import "server-only";
import { sortSchedule } from "@/lib/eventRules";
import type { EventDoc } from "../models/Event";
import { clockParts, dayBadge, dayLabel, timeLabel, timeRange, utcToZoned, zoneLabel } from "./time";

/**
 * The API shape of an event. Values the forms edit (`date`, `startTime`…) are in the wedding's
 * time zone, and `display` holds every label already formatted, so the browser does no date maths.
 */
export function toPublicEvent(e: EventDoc, timeZone: string) {
  const start = utcToZoned(e.startAt, timeZone);
  const end = utcToZoned(e.endAt, timeZone);
  const endsNextDay = end.day !== start.day;
  const clock = clockParts(start.time);
  const schedule = sortSchedule(
    (e.schedule ?? []).map((row) => ({ id: String((row as { _id?: unknown })._id ?? ""), time: row.time, title: row.title })),
    start.time,
    end.time,
  );
  return {
    id: String(e._id),
    name: e.name,
    description: e.description ?? "",
    date: start.day,
    startTime: start.time,
    endTime: end.time,
    endsNextDay,
    venue: { name: e.venue?.name ?? "", address: e.venue?.address ?? "" },
    schedule: schedule.map((row) => ({ ...row, label: clockParts(row.time).clock, fullLabel: timeLabel(row.time) })),
    /** Send back with an edit; a save made after someone else's is refused (409 edited_elsewhere). */
    version: e.updatedAt ? new Date(e.updatedAt).toISOString() : "",
    display: {
      day: dayLabel(start.day),
      badge: dayBadge(start.day),
      clock: clock.clock,
      period: clock.period,
      startLabel: timeLabel(start.time),
      timeRange: timeRange(start.time, end.time, endsNextDay),
      /** "India Standard Time": every time above is in this zone. */
      zone: zoneLabel(timeZone),
    },
  };
}

export type PublicEvent = ReturnType<typeof toPublicEvent>;
