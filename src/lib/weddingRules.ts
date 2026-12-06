/** Wedding rules shared by the form and the API (PRD 3.9), so both always agree. */
export const WEDDING_TIMEZONE = "Asia/Kolkata"; // V1 default; changeable later in Settings
export const MAX_YEARS_AHEAD = 5;
/** Longest celebration, first day to last. */
export const MAX_WEDDING_DAYS = 30;
export const NAME_MAX = 80;
export const STORY_MAX = 300;
export const CITY_MAX = 80;
export const VENUE_MAX = 120;

const DAY_MS = 86_400_000;

/** True only for a real calendar day written as YYYY-MM-DD (rejects 2027-02-30). */
export function isRealDay(day: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const d = new Date(`${day}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === day;
}

export function addDays(day: string, days: number): string {
  return new Date(new Date(`${day}T00:00:00Z`).getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

export function addYears(day: string, years: number): string {
  return `${Number(day.slice(0, 4)) + years}${day.slice(4)}`;
}
