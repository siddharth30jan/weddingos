/** Event rules shared by the forms and the API (PRD 5), so both always agree. */
export const EVENT_NAME_MAX = 80;
export const EVENT_DESCRIPTION_MAX = 500;
export const EVENT_PLACE_MAX = 120;
export const EVENT_ADDRESS_MAX = 300;
export const MAX_EVENTS = 30;
export const SCHEDULE_MAX = 30;
export const SCHEDULE_TITLE_MAX = 120;

/** Names offered when a wedding has no events yet. */
export const SUGGESTED_EVENTS = ["Mehendi", "Haldi", "Sangeet", "Wedding ceremony", "Reception"] as const;

/** True only for a 24-hour time written as HH:mm (00:00 – 23:59). */
export function isRealTime(time: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
}

/** "19:45" → 1185. */
export function minutesOf(time: string): number {
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
}

/**
 * Where a schedule row falls in the event, in minutes from midnight of the start day. A row only
 * counts as the next morning when the event runs past midnight and the row is between midnight
 * and the end ("00:30" in a 9:30 PM – 1:00 AM reception). Everything else sorts by clock time,
 * so "17:00 Baraat" stays before a 6:00 PM ceremony's other rows.
 */
export function scheduleMinute(time: string, startTime: string, endTime: string): number {
  const t = minutesOf(time);
  const endsNextDay = minutesOf(endTime) < minutesOf(startTime);
  return endsNextDay && t < minutesOf(startTime) && t <= minutesOf(endTime) ? t + 1440 : t;
}

/** Schedule rows in the order they happen. */
export function sortSchedule<T extends { time: string }>(rows: T[], startTime: string, endTime: string): T[] {
  return rows
    .map((row, i) => ({ row, i, at: scheduleMinute(row.time, startTime, endTime) }))
    .sort((a, b) => a.at - b.at || a.i - b.i)
    .map((x) => x.row);
}
