import "server-only";

/**
 * Wall-clock time in a time zone ↔ UTC, without a date library. Event times are typed as a
 * calendar day and a time in the wedding's zone ("2027-02-13", "19:00") and stored in UTC.
 */

const partsCache = new Map<string, Intl.DateTimeFormat>();
function formatter(timeZone: string) {
  let f = partsCache.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    partsCache.set(timeZone, f);
  }
  return f;
}

/** The wall-clock reading of `ms` in `timeZone`, as if it were UTC (so differences are the offset). */
function wallClockMs(ms: number, timeZone: string): number {
  const p = Object.fromEntries(formatter(timeZone).formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour), Number(p.minute), Number(p.second));
}

/** "2027-02-13" + "19:00" in Asia/Kolkata → the UTC instant. Handles zones with daylight saving. */
export function zonedToUtc(day: string, time: string, timeZone: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  const asUtc = Date.UTC(y, m - 1, d, h, mi);
  let ms = asUtc - (wallClockMs(asUtc, timeZone) - asUtc);
  const again = asUtc - (wallClockMs(ms, timeZone) - ms);
  if (again !== ms) ms = again;
  return new Date(ms);
}

/** A UTC instant → its calendar day and time in `timeZone`. */
export function utcToZoned(date: Date, timeZone: string): { day: string; time: string } {
  const iso = new Date(wallClockMs(date.getTime(), timeZone)).toISOString();
  return { day: iso.slice(0, 10), time: iso.slice(11, 16) };
}

/** "2027-02-13" → the next calendar day. */
export function nextDay(day: string): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "2027-02-13" → "Saturday, 13 February". */
export function dayLabel(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  return `${WEEKDAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

/** "2027-02-13" → { month: "FEB", day: "13" } for the date badge. */
export function dayBadge(day: string): { month: string; day: string } {
  const d = new Date(`${day}T00:00:00Z`);
  return { month: MONTHS[d.getUTCMonth()].slice(0, 3).toUpperCase(), day: String(d.getUTCDate()) };
}

/** "19:00" → { clock: "7:00", period: "PM" }. */
export function clockParts(time: string): { clock: string; period: "AM" | "PM" } {
  const h = Number(time.slice(0, 2));
  const m = time.slice(3, 5);
  return { clock: `${h % 12 === 0 ? 12 : h % 12}:${m}`, period: h < 12 ? "AM" : "PM" };
}

/** "19:00" → "7:00 PM"; "00:00" → "midnight". */
export function timeLabel(time: string): string {
  if (time === "00:00") return "midnight";
  const { clock, period } = clockParts(time);
  return `${clock} ${period}`;
}

/**
 * The designed time ranges: "4:00 – 9:00 PM", "10:00 AM – 1:00 PM", "7:00 PM – midnight",
 * "9:30 PM – 1:00 AM". The period is said once when both ends share it on the same day.
 */
export function timeRange(start: string, end: string, endsNextDay: boolean): string {
  const a = clockParts(start);
  const b = clockParts(end);
  if (!endsNextDay && end !== "00:00" && a.period === b.period) return `${a.clock} – ${b.clock} ${b.period}`;
  return `${timeLabel(start)} – ${timeLabel(end)}`;
}

const zoneNames = new Map<string, string>();
/** "Asia/Kolkata" → "India Standard Time", shown next to event times so nobody reads them as local. */
export function zoneLabel(timeZone: string): string {
  let label = zoneNames.get(timeZone);
  if (!label) {
    const part = new Intl.DateTimeFormat("en-GB", { timeZone, timeZoneName: "longGeneric" })
      .formatToParts(new Date())
      .find((p) => p.type === "timeZoneName");
    label = part?.value ?? timeZone;
    zoneNames.set(timeZone, label);
  }
  return label;
}
