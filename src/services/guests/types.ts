/** Shapes returned by the guests endpoints (API Reference 6 and 12.1). Every label is formatted by the server. */
export type RsvpStatus = "not_responded" | "responded" | "declined";
export type AttendanceStatus = "attending" | "not_attending" | "pending";

export interface GuestPerson {
  id: string;
  name: string;
  isPrimary: boolean;
  notes: string;
  addedBy: "host" | "guest";
  /** One entry per event the household is invited to, in event order. */
  attendance: { eventId: string; status: AttendanceStatus }[];
}

export interface HouseholdRow {
  id: string;
  displayName: string;
  email: string;
  phone: string;
  invitedEventIds: string[];
  guestCount: number;
  attendingCount: number;
  rsvp: { status: RsvpStatus; label: string };
  /** The invitation email: sent automatically when the household is added. */
  invitation: { status: "not_sent" | "sent" | "failed"; label: string };
  version: string;
  display: { invited: string };
}

export type InvitationSend = { sent: true } | { sent: false; reason: "failed" | "daily_limit" | "no_email" | "link_unreadable" };

export interface HouseholdDetail extends HouseholdRow {
  notes: string;
  guests: GuestPerson[];
  rsvpNote: string;
  reopened: boolean;
  /** Whether the family can still change their own RSVP from their link. */
  editingOpen: boolean;
  display: { invited: string; responded: string; linkIssued: string };
}

export interface RsvpSummary {
  households: number;
  byStatus: Record<RsvpStatus, number>;
  guests: number;
  attending: number;
  events: { id: string; name: string; invited: number; attending: number; notAttending: number; pending: number }[];
}

export interface GuestsList {
  households: HouseholdRow[];
  page: number;
  pageSize: number;
  total: number;
  summary: RsvpSummary;
  events: { id: string; name: string; when: string }[];
  /** "2027-01-31", or null. */
  rsvpDeadline: string | null;
  display: { rsvpDeadline: string };
}

export interface ListFilters {
  rsvpStatus?: RsvpStatus;
  eventId?: string;
  search?: string;
  page?: number;
}

export interface HouseholdInput {
  displayName: string;
  primaryGuestName: string;
  email: string;
  phone: string;
  invitedEventIds: string[];
  notes: string;
}

/** What a family's link shows. */
export interface Invitation {
  wedding: { couple: string; bride: string; groom: string; startDate: string; endDate: string; city: string; story: string };
  household: { displayName: string; email: string };
  events: { id: string; name: string; when: string; venue: string }[];
  guests: GuestPerson[];
  rsvp: { status: RsvpStatus; note: string; answered: boolean };
  /** "31 January", or null. */
  deadline: string | null;
  open: boolean;
  version: string;
}

export interface RsvpInput {
  version: string;
  declined: boolean;
  note: string;
  guests: { id: string | null; name: string; notes: string; attending: string[] }[];
}

export interface GuestsService {
  list(weddingId: string, filters: ListFilters): Promise<GuestsList>;
  get(weddingId: string, householdId: string): Promise<{ household: HouseholdDetail }>;
  create(weddingId: string, input: HouseholdInput): Promise<{ household: HouseholdDetail; link: string; invitation: InvitationSend }>;
  sendInvitation(weddingId: string, householdId: string): Promise<{ household: HouseholdDetail; invitation: InvitationSend }>;
  update(weddingId: string, householdId: string, input: Partial<Omit<HouseholdInput, "primaryGuestName">> & { version: string }): Promise<{ household: HouseholdDetail }>;
  remove(weddingId: string, householdId: string): Promise<void>;
  addGuest(weddingId: string, householdId: string, input: { version: string; name: string; notes: string }): Promise<{ household: HouseholdDetail }>;
  updateGuest(
    weddingId: string,
    householdId: string,
    guestId: string,
    input: { version: string; name?: string; notes?: string; attendance?: { eventId: string; status: "attending" | "not_attending" }[] },
  ): Promise<{ household: HouseholdDetail }>;
  removeGuest(weddingId: string, householdId: string, guestId: string, version: string): Promise<{ household: HouseholdDetail }>;
  reopen(weddingId: string, householdId: string, version: string): Promise<{ household: HouseholdDetail }>;
  link(weddingId: string, householdId: string): Promise<{ link: string | null }>;
  rotateLink(weddingId: string, householdId: string, version: string): Promise<{ household: HouseholdDetail; link: string; invitation: InvitationSend }>;
  setDeadline(weddingId: string, day: string | null): Promise<void>;
  exportUrl(weddingId: string): string;
  invitation(token: string): Promise<{ invitation: Invitation }>;
  submitRsvp(token: string, input: RsvpInput): Promise<{ invitation: Invitation; emailSent: boolean | null }>;
}
