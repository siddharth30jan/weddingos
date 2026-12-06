import "server-only";

/** Today's date (YYYY-MM-DD) in a time zone, built from parts so it never depends on locale formatting. */
export function todayIn(timeZone: string, now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** "2027-02-12" → Date at 00:00 UTC. Wedding dates are calendar days, stored at UTC midnight. */
export function parseDay(day: string): Date {
  return new Date(`${day}T00:00:00.000Z`);
}

export function formatDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Whole days from today (in the wedding's time zone) to the start date. 0 on the day itself, negative after. */
export function daysUntil(start: Date, timeZone: string, now = new Date()): number {
  const today = parseDay(todayIn(timeZone, now));
  return Math.round((start.getTime() - today.getTime()) / 86_400_000);
}
