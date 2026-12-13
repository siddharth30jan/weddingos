/** Props for the guest-facing invitation pages. Every string arrives ready to show. */

export interface InviteEvent {
  id: string;
  name: string;
  when: string;
  venue: string;
}

export interface InviteHeader {
  /** "S & S" monogram. */
  monogram: string;
  household: string;
}

export interface InvitationScreenProps {
  header: InviteHeader;
  card: { eyebrow: string; bride: string; groom: string; invite: string; datesLine: string };
  greeting: { eyebrow: string; name: string; body: string };
  events: InviteEvent[];
  /** The main button: "RSVP for your family", or "View or change our RSVP". */
  action: { label: string; onClick: () => void } | null;
  footnote: string;
  photos: { title: string; body: string };
  privacy: string;
}

export interface PersonDraftProps {
  key: string;
  name: string;
  sub: string;
  options: { id: string; label: string; checked: boolean }[];
  cantCome: { label: string; checked: boolean };
  error?: string;
  remove?: { label: string; ariaLabel: string; onClick: () => void };
  onToggle: (eventId: string) => void;
  onCantCome: () => void;
}

export interface RsvpScreenProps {
  header: InviteHeader;
  back: { label: string; onClick: () => void };
  title: string;
  intro: string;
  problem?: string;
  people: PersonDraftProps[];
  add: { label: string; onClick: () => void; disabled?: string };
  tally: { title: string; rows: { label: string; value: string }[] };
  note: { label: string; optional: string; value: string; max: number; onChange: (v: string) => void };
  submit: { label: string; busy: boolean; busyLabel: string; onClick: () => void; footnote: string };
  /** Focus moves here after a failed submit: the first person with a problem, or the alert. */
  focus?: { key: string; target: string };
}

export interface AddPersonSheetProps {
  title: string;
  intro: string;
  closeLabel: string;
  name: { label: string; value: string; error?: string; max: number; onChange: (v: string) => void };
  notes: { label: string; optional: string; value: string; max: number; onChange: (v: string) => void };
  events: { legend: string; note: string; options: { id: string; label: string; checked: boolean }[]; onToggle: (id: string) => void; error?: string };
  submitLabel: string;
  onSubmit: () => void;
  onClose: () => void;
}

export interface DoneScreenProps {
  header: InviteHeader;
  title: string;
  body: string;
  emailNote?: string;
  summary: { title: string; rows: { name: string; who: string; badge: string }[]; declinedNote?: string; note?: string };
  actions: { label: string; onClick: () => void; primary?: boolean }[];
  footnote?: string;
  photos?: { title: string; body: string };
  /** "RSVPS CLOSED ON 31 JANUARY": the read-only view after the deadline. */
  closedBadge?: string;
  help?: { title: string; body: string };
}

export interface GoneScreenProps {
  brand: string;
  title: string;
  body: string;
  privacy: string;
}
