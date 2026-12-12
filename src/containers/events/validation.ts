/** Checks the event form before it is sent, with the same rules as the API (src/lib/eventRules). */
import { EVENT_ADDRESS_MAX, EVENT_DESCRIPTION_MAX, EVENT_NAME_MAX, EVENT_PLACE_MAX, SCHEDULE_TITLE_MAX, isRealTime } from "@/lib/eventRules";
import { isRealDay } from "@/lib/weddingRules";
import type { EventField } from "@/presentation/events/types";
import { eventsCopy as c } from "./eventsContent";

export type EventValues = Record<EventField, string>;

export const EVENT_FIELD_ORDER: EventField[] = ["name", "date", "startTime", "endTime", "place", "address", "description"];

/** Date and past-date limits are checked by the server, in the wedding's time zone. */
export function validateEvent(v: EventValues): Partial<Record<EventField, string>> {
  const e = c.errors;
  const errors: Partial<Record<EventField, string>> = {};
  const name = v.name.trim();
  if (!name) errors.name = e.name.missing;
  else if (name.length > EVENT_NAME_MAX) errors.name = e.name.long;

  if (!v.date) errors.date = e.date.missing;
  else if (!isRealDay(v.date)) errors.date = e.date.invalid;

  if (!v.startTime) errors.startTime = e.startTime.missing;
  else if (!isRealTime(v.startTime)) errors.startTime = e.startTime.invalid;

  if (!v.endTime) errors.endTime = e.endTime.missing;
  else if (!isRealTime(v.endTime)) errors.endTime = e.endTime.invalid;
  else if (v.endTime === v.startTime) errors.endTime = e.endTime.same;

  if (v.place.trim().length > EVENT_PLACE_MAX) errors.place = e.place.long;
  if (v.address.trim().length > EVENT_ADDRESS_MAX) errors.address = e.address.long;
  if (v.description.trim().length > EVENT_DESCRIPTION_MAX) errors.description = e.description.long;
  return errors;
}

export interface ScheduleDraftRow {
  key: string;
  time: string;
  title: string;
}

/** Every row needs a time and a title. Returns errors by row key. */
export function validateSchedule(rows: ScheduleDraftRow[]) {
  const s = c.schedule.errors;
  const errors: Record<string, { time?: string; title?: string }> = {};
  for (const row of rows) {
    const time = !isRealTime(row.time) ? s.time : undefined;
    const t = row.title.trim();
    const title = !t ? s.title : t.length > SCHEDULE_TITLE_MAX ? s.long : undefined;
    if (time || title) errors[row.key] = { time, title };
  }
  return errors;
}
