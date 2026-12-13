import "server-only";
import { RSVP_LABEL, type AttendanceStatus, type RsvpStatus } from "@/lib/guestRules";
import type { GuestDoc } from "../models/Guest";
import type { HouseholdDoc } from "../models/Household";

/** A wedding event as guests and the guest list see it, labels already formatted. */
export interface EventInfo {
  id: string;
  name: string;
  /** "Fri 12 Feb · 7:00 PM" */
  when: string;
  venue: string;
  /** The event's start, to put events in order and tell which have happened. */
  startAt: Date;
}

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** 2027-01-31 (stored at 00:00 UTC) → "31 January". */
export const dayMonth = (d: Date) => `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;

/** "12 Dec", in the wedding's time zone. */
export function shortDay(d: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "numeric", timeZone }).formatToParts(d);
  const day = parts.find((p) => p.type === "day")?.value ?? "";
  const month = Number(parts.find((p) => p.type === "month")?.value ?? 1);
  return `${day} ${SHORT_MONTHS[month - 1]}`;
}

export interface PublicGuest {
  id: string;
  name: string;
  isPrimary: boolean;
  notes: string;
  addedBy: "host" | "guest";
  attendance: { eventId: string; status: AttendanceStatus }[];
}

export function toPublicGuest(g: GuestDoc, events: EventInfo[]): PublicGuest {
  const by = new Map(g.attendance.map((a) => [String(a.eventId), a.status as AttendanceStatus]));
  return {
    id: String(g._id),
    name: g.name,
    isPrimary: Boolean(g.isPrimary),
    notes: g.notes ?? "",
    addedBy: g.addedBy as "host" | "guest",
    // In event order, and only for events the household is still invited to.
    attendance: events.filter((e) => by.has(e.id)).map((e) => ({ eventId: e.id, status: by.get(e.id)! })),
  };
}

/** Primary recipient first, then in the order people were added. */
export function guestOrder(a: GuestDoc, b: GuestDoc) {
  return Number(b.isPrimary) - Number(a.isPrimary) || (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0) || String(a._id).localeCompare(String(b._id));
}

/** "All 6 events" when invited to everything, otherwise the names in event order. */
export function invitedLabel(ids: string[], events: EventInfo[]) {
  const invited = events.filter((e) => ids.includes(e.id));
  if (!invited.length) return "No events";
  if (invited.length === events.length && events.length > 1) return `All ${events.length} events`;
  return invited.map((e) => e.name).join(", ");
}

/** One row of the guest list. */
export function toHouseholdRow(h: HouseholdDoc, guests: GuestDoc[], events: EventInfo[], timeZone = "Asia/Kolkata") {
  const ids = h.invitedEventIds.map(String);
  const status = (h.rsvp?.status ?? "not_responded") as RsvpStatus;
  return {
    id: String(h._id),
    displayName: h.displayName,
    email: h.email ?? "",
    phone: h.phone ?? "",
    invitedEventIds: events.filter((e) => ids.includes(e.id)).map((e) => e.id),
    guestCount: guests.length,
    attendingCount: guests.filter((g) => g.attendance.some((a) => a.status === "attending")).length,
    rsvp: { status, label: RSVP_LABEL[status] },
    version: h.updatedAt ? new Date(h.updatedAt).toISOString() : "",
    invitation: invitationOf(h, timeZone),
    display: { invited: invitedLabel(ids, events) },
  };
}

/** The invitation email's state, as the list and panel show it. */
function invitationOf(h: HouseholdDoc, timeZone: string) {
  let status = (h.invitation?.status ?? "not_sent") as "not_sent" | "sent" | "failed";
  // Sent to an older address: the current one hasn't had it.
  if (status === "sent" && h.invitation?.sentTo && h.invitation.sentTo !== h.email) status = "not_sent";
  const at = status === "sent" ? h.invitation?.lastSentAt : h.invitation?.lastAttemptAt;
  const day = at ? shortDay(at, timeZone) : "";
  const label = status === "sent" ? `Sent ${day}` : status === "failed" ? "Couldn't send" : "Not sent";
  return { status, label };
}

/** A household opened in the dashboard: the row plus its people and RSVP details. */
export function toHouseholdDetail(h: HouseholdDoc, guests: GuestDoc[], events: EventInfo[], timeZone: string, editingOpen: boolean) {
  const sorted = [...guests].sort(guestOrder);
  return {
    ...toHouseholdRow(h, guests, events, timeZone),
    notes: h.notes ?? "",
    guests: sorted.map((g) => toPublicGuest(g, events)),
    rsvpNote: h.rsvp?.note ?? "",
    reopened: Boolean(h.rsvp?.reopenedAt),
    editingOpen,
    display: {
      invited: invitedLabel(h.invitedEventIds.map(String), events),
      responded: h.rsvp?.lastRespondedAt ? `Replied ${shortDay(h.rsvp.lastRespondedAt, timeZone)}` : "",
      linkIssued: h.invite?.issuedAt ? `Link made ${shortDay(h.invite.issuedAt, timeZone)}` : "",
    },
  };
}

export type HouseholdRow = ReturnType<typeof toHouseholdRow>;
export type HouseholdDetail = ReturnType<typeof toHouseholdDetail>;
