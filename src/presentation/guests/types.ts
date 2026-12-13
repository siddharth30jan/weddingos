import type { Notice } from "../events/types";

export type Tone = "sage" | "blush" | "sand" | "terracotta";

export interface TextField {
  label: string;
  value: string;
  error?: string;
  max: number;
  optional?: string;
  hint?: string;
  type?: "text" | "email" | "tel";
  autoComplete?: string;
}

export type HouseholdField = "displayName" | "primaryGuestName" | "email" | "phone" | "notes" | "invitedEventIds";

export interface HouseholdForm {
  fields: Partial<Record<Exclude<HouseholdField, "invitedEventIds">, TextField>>;
  events: { legend: string; options: { id: string; label: string; checked: boolean }[]; error?: string };
  onChange: (field: Exclude<HouseholdField, "invitedEventIds">, value: string) => void;
  onToggleEvent: (id: string) => void;
  submit: { label: string; busy: boolean; busyLabel: string; disabled?: boolean };
  onSubmit: () => void;
}

export interface PersonRow {
  id: string;
  name: string;
  sub: string;
  attendance: { eventId: string; event: string; value: "attending" | "not_attending" | "pending"; label: string; onChange: (v: "attending" | "not_attending") => void }[];
  remove?: { label: string; ariaLabel: string; onClick: () => void };
}

export interface HouseholdPanelProps {
  title: string;
  closeLabel: string;
  onClose: () => void;
  busy: boolean;
  problem?: string;
  status?: { label: string; tone: Tone; detail: string };
  form: HouseholdForm;
  formTitle?: string;
  /** Only for a household that already exists. */
  people?: {
    title: string;
    attendanceLabels: { attending: string; not_attending: string; pending: string };
    rows: PersonRow[];
    add: { label: string; name: TextField; onChange: (v: string) => void; onAdd: () => void; disabled?: string };
    rsvpNote?: { label: string; text: string };
  };
  link?: {
    title: string;
    body: string;
    copy: { label: string; onClick: () => void; done?: string };
    url?: string;
    rotate: { label: string; confirming: boolean; confirmText: string; confirmLabel: string; cancelLabel: string; onClick: () => void; onConfirm: () => void; onCancel: () => void };
    reopen?: { text: string; label: string; onClick: () => void };
    invitation: { title: string; text: string; failed: boolean; resend: { label: string; onClick: () => void } };
    closedNote?: string;
  };
  remove?: { label: string; confirming: boolean; confirmText: string; confirmLabel: string; cancelLabel: string; onClick: () => void; onConfirm: () => void; onCancel: () => void };
  focusRequest?: { key: string; name: string };
}

export interface HouseholdRowData {
  id: string;
  name: string;
  email: string;
  guests: string;
  invited: string;
  rsvp: { label: string; tone: Tone };
  invitation: { label: string; tone: Tone };
  openLabel: string;
  highlight: boolean;
  loading: boolean;
}

export interface GuestsViewProps {
  title: string;
  subtitle: string;
  notice?: Notice;
  exportLink?: { label: string; href: string };
  create: { label: string; onOpen: () => void };
  stats: { label: string; value: string; tone: Tone }[];
  perEvent: { title: string; items: { name: string; value: string; detail: string }[]; empty?: string };
  deadline: {
    label: string;
    text: string;
    edit?: { inputLabel: string; value: string; min: string; max: string; error?: string; onChange: (v: string) => void; save: string; clear?: string; onSave: () => void; onClear: () => void; busy: boolean };
  };
  noEvents?: { text: string; link: { label: string; href: string } };
  tabs: { label: string; count: number; current: boolean; onClick: () => void }[];
  eventFilter: { label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void };
  search: { label: string; value: string; onChange: (v: string) => void };
  panel: HouseholdPanelProps | null;
  table: { caption: string; headers: string[]; rows: HouseholdRowData[]; onOpen: (id: string) => void; loading: boolean; empty: string; problem?: string };
  more?: { label: string; onClick: () => void; busy: boolean };
  showing: string;
  createFocusKey?: string;
  rowFocus?: { key: string; id: string };
}
