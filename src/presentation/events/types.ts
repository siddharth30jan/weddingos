import type { FocusRequest } from "../auth/types";
import type { NavLink } from "../shared/types";

export type EventField = "name" | "date" | "startTime" | "endTime" | "place" | "address" | "description";

export interface EventFormField {
  name: EventField;
  label: string;
  optionalLabel?: string;
  kind: "text" | "date" | "time" | "textarea";
  value: string;
  placeholder?: string;
  hint?: string;
  error?: string;
  /** Characters allowed (text and textarea); textareas show a counter. */
  max?: number;
}

export interface EventFormProps {
  title: string;
  subtitle?: string;
  closeLabel: string;
  fields: EventFormField[];
  /** Name chips for an empty wedding (Mehendi, Haldi…); picking one fills the name. */
  suggestions?: { label: string; items: string[]; onPick: (name: string) => void };
  submit: { label: string; busy: boolean };
  cancelLabel: string;
  /** A problem that is not about one field (offline, someone else's edit, the event limit). */
  problem?: string;
  /** Admins only: "Delete event", with a confirm step while `confirming`. */
  remove?: {
    label: string;
    question: string;
    confirmLabel: string;
    keepLabel: string;
    confirming: boolean;
    busy: boolean;
    /** Changes when focus should return to "Delete event" (after Keep it, or a failed delete). */
    focusKey: number;
    onAsk: () => void;
    onConfirm: () => void;
    onKeep: () => void;
  };
  busy: boolean;
  focusRequest: FocusRequest | null;
  onChange: (name: EventField, value: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}

export interface Notice {
  title: string;
  body: string;
  link?: NavLink;
  dismissLabel: string;
  onDismiss: () => void;
}

/** One event as the list and timeline show it. Every label is ready to print. */
export interface EventCardData {
  id: string;
  href: string;
  openLabel: string;
  /** "Open Sangeet", for screen readers. */
  openAriaLabel: string;
  name: string;
  clock: string;
  period: string;
  /** "Main lawn · 7:00 PM – midnight". */
  meta: string;
  timeRange: string;
  place: string;
  description: string;
  /** Position in the wedding, to vary the badge colour like the design. */
  tone: "sage" | "sand" | "blush" | "olive";
  /** Timeline only: the event's schedule. */
  schedule: { id: string; time: string; title: string }[];
}

export interface EventDayGroup {
  day: string;
  events: EventCardData[];
}

export interface EventsViewProps {
  title: string;
  subtitle: string;
  views: { label: string; options: { key: "list" | "timeline"; label: string; href: string; current: boolean }[] };
  create?: { label: string; onOpen: () => void; disabled: boolean; disabledNote?: string };
  form?: EventFormProps;
  notice?: Notice;
  createFocusKey?: number;
  view: "list" | "timeline";
  groups: EventDayGroup[];
  empty?: { title: string; body: string; cta?: { label: string; onClick: () => void } };
  timelineNote: string;
}

export interface ScheduleEditorRow {
  key: string;
  time: string;
  title: string;
  timeError?: string;
  titleError?: string;
}

export interface ScheduleEditorProps {
  title: string;
  lead: string;
  rows: ScheduleEditorRow[];
  titleMax: number;
  labels: {
    time: string;
    title: string;
    titlePlaceholder: string;
    remove: (n: number) => string;
    add: string;
    save: string;
    saving: string;
    discard: string;
    empty: string;
    saved: string;
  };
  canEdit: boolean;
  dirty: boolean;
  busy: boolean;
  saved: boolean;
  limitReached: boolean;
  problem?: string;
  focusRequest: FocusRequest | null;
  onChange: (key: string, field: "time" | "title", value: string) => void;
  onAdd: () => void;
  onRemove: (key: string) => void;
  onSave: () => void;
  onDiscard: () => void;
}

export interface EventViewProps {
  breadcrumb: { parent: NavLink; current: string };
  name: string;
  /** "Saturday, 13 February · 7:00 PM – midnight · Main lawn, Umaid Bhawan". */
  meta: string;
  edit?: { label: string; onOpen: () => void };
  /** "+ Add task": opens a new task for this event on the Tasks page. */
  addTask?: NavLink;
  /** The event's tasks: the Tasks tab, and a card on Overview. */
  tasks: import("../tasks/types").EventTasksProps;
  form?: EventFormProps;
  notice?: Notice;
  editFocusKey?: number;
  /** Overview and Schedule switch in place (`onSelect`); the others aren't built yet (no `href`). */
  tabs: {
    label: string;
    items: { key: string; label: string; href?: string; current: boolean; onSelect?: () => void }[];
    soonLabel: string;
  };
  tab: "overview" | "schedule" | "tasks";
  overview: {
    schedule: {
      title: string;
      editLink?: TabLink;
      rows: { id: string; time: string; title: string }[];
      empty: string;
      emptyLink?: TabLink;
    };
    details: { title: string; rows: { label: string; value: string }[] };
    later: { title: string; body: string };
  };
  schedule: ScheduleEditorProps;
}

/** A link that switches tab in place; `href` keeps open-in-new-tab working. */
export interface TabLink extends NavLink {
  onSelect: () => void;
}

export interface UpcomingEventsCardProps {
  title: string;
  link?: NavLink;
  rows: {
    id: string;
    href: string;
    month: string;
    day: string;
    /** "Saturday, 13 February", read to screen readers in place of the badge. */
    dateLabel: string;
    name: string;
    meta: string;
    tone: EventCardData["tone"];
  }[];
  empty?: { body: string; link: NavLink };
}
