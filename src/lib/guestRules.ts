/** Guests & invitations limits (PRD 7 and 9, Database design 6). Shared by the server and the forms. */
export const HOUSEHOLD_NAME_MAX = 120;
export const GUEST_NAME_MAX = 80;
export const GUEST_NOTES_MAX = 200;
export const HOUSEHOLD_NOTES_MAX = 500;
export const RSVP_NOTE_MAX = 500;
/** Not a product cap: a safeguard against junk submissions (PRD 7.2), per household. */
export const MAX_GUESTS_PER_HOUSEHOLD = 50;
export const MAX_HOUSEHOLDS = 1000;
/** Households per page in the dashboard list. */
export const HOUSEHOLD_PAGE_SIZE = 50;

export const RSVP_STATUSES = ["not_responded", "responded", "declined"] as const;
export type RsvpStatus = (typeof RSVP_STATUSES)[number];
export const ATTENDANCE_STATUSES = ["attending", "not_attending", "pending"] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export const RSVP_LABEL: Record<RsvpStatus, string> = {
  not_responded: "No response",
  responded: "Responded",
  declined: "Declined",
};

/**
 * A household's RSVP state from its guests' attendance: anyone attending anything → responded;
 * any answer still missing (or nothing to answer) → not responded; everyone answered no → declined.
 * So a family the couple answered for only in part still counts as waiting for a reply.
 */
export function rsvpStatusOf(guests: { attendance: { status: AttendanceStatus }[] }[]): RsvpStatus {
  const all = guests.flatMap((g) => g.attendance.map((a) => a.status));
  if (all.includes("attending")) return "responded";
  if (!all.length || all.includes("pending")) return "not_responded";
  return "declined";
}

/** Phone numbers are kept as digits with an optional leading +, 8 to 15 digits (for WhatsApp). */
export function normalisePhone(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const digits = trimmed.replace(/[\s().-]/g, "");
  return /^\+?\d{8,15}$/.test(digits) ? digits : null;
}
