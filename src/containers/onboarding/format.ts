/** Display formatting for the preview card and confirmation screen. */

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function parts(day: string) {
  const [y, m, d] = day.split("-").map(Number);
  return { y, m, d };
}

/** "2027-02-12","2027-02-14" → "12 – 14 February 2027"; across months or years it spells both out. */
export function formatDateRange(start: string, end: string): string {
  if (!start) return "";
  const a = parts(start);
  if (!end || end === start) return `${a.d} ${MONTHS[a.m - 1]} ${a.y}`;
  const b = parts(end);
  if (a.y === b.y && a.m === b.m) return `${a.d} – ${b.d} ${MONTHS[a.m - 1]} ${a.y}`;
  if (a.y === b.y) return `${a.d} ${MONTHS[a.m - 1]} – ${b.d} ${MONTHS[b.m - 1]} ${a.y}`;
  return `${a.d} ${MONTHS[a.m - 1]} ${a.y} – ${b.d} ${MONTHS[b.m - 1]} ${b.y}`;
}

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
