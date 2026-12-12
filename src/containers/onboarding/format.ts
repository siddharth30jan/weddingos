/** Display formatting for the preview card and confirmation screen. */

export { formatDateRange } from "../shared/dates";

export function firstName(full: string): string {
  return full.trim().split(/\s+/)[0] ?? "";
}

/** "Meera & Aarav", with the creator's name first. */
export function coupleNames(first: string, second: string): string {
  const a = firstName(first);
  const b = firstName(second);
  if (a && b) return `${a} & ${b}`;
  if (a || b) return `${a || b} & …`;
  return "";
}
