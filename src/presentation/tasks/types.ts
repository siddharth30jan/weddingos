import type { FocusRequest } from "../auth/types";
import type { NavLink } from "../shared/types";

export type Tint = "olive" | "blush" | "terracotta" | "gold" | "sage";
export type DueTone = "overdue" | "today" | "soon" | "normal" | "none" | "done";

/** One card on the board. Every label is ready to print. */
export interface TaskCardData {
  id: string;
  title: string;
  /** "Open Confirm mehendi artist", for screen readers. */
  openLabel: string;
  event?: string;
  /** Shown only for High and Urgent. */
  priority?: { label: string; strong: boolean };
  due: { label: string; tone: DueTone };
  assignee?: { initial: string; name: string; tint: Tint };
  done: boolean;
  /** Its panel is being fetched. */
  loading?: boolean;
  /** Just saved: highlighted briefly so people see where it went. */
  highlight?: boolean;
}

export interface TaskColumn {
  key: string;
  title: string;
  count: number;
  tone: "sand" | "sage" | "blush" | "gold";
  cards: TaskCardData[];
  empty: string;
  /** Completed: "Show all 31" when only the latest are shown. */
  more?: { label: string; onClick: () => void };
}

export interface SelectOption {
  value: string;
  label: string;
}

export interface TaskFilters {
  label: string;
  event: { label: string; value: string; options: SelectOption[]; onChange: (v: string) => void };
  assignee: { label: string; value: string; options: SelectOption[]; onChange: (v: string) => void };
  mine: { label: string; pressed: boolean; onToggle: () => void };
  overdue: { label: string; pressed: boolean; onToggle: () => void };
  clear?: { label: string; onClick: () => void };
}

export type TaskField = "title" | "description" | "eventId" | "assigneeId" | "priority" | "deadline" | "status";

export interface TaskPanelProps {
  title: string;
  closeLabel: string;
  problem?: string;
  fields: {
    title: { label: string; value: string; placeholder: string; max: number; error?: string };
    description: { label: string; optional: string; value: string; placeholder: string; max: number; error?: string };
    eventId: { label: string; value: string; options: SelectOption[]; error?: string };
    assigneeId: { label: string; value: string; options: SelectOption[]; error?: string; readOnlyNote?: string };
    priority: { label: string; value: string; options: SelectOption[] };
    deadline: { label: string; optional: string; value: string; hint: string; error?: string };
    status: { label: string; value: string; options: SelectOption[] };
  };
  /** Existing tasks: who added it and what happened since, newest first. */
  history?: { title: string; items: { id: string; text: string; when: string }[] };
  submit: { label: string; busy: boolean };
  cancelLabel: string;
  remove?: {
    label: string;
    question: string;
    confirmLabel: string;
    keepLabel: string;
    confirming: boolean;
    busy: boolean;
    focusKey: number;
    onAsk: () => void;
    onConfirm: () => void;
    onKeep: () => void;
  };
  busy: boolean;
  focusRequest: FocusRequest | null;
  onChange: (field: TaskField, value: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}

export interface TasksViewProps {
  title: string;
  subtitle: { text: string; overdue?: string };
  create: { label: string; onOpen: () => void };
  createFocusKey: number;
  /** Focus goes back to this card when its panel closes. */
  cardFocus?: { key: number; id: string };
  filters: TaskFilters;
  panel?: TaskPanelProps;
  notice?: { tone: "success" | "warning"; title: string; body: string; dismissLabel: string; onDismiss: () => void };
  error?: string;
  columns: TaskColumn[];
  onOpenCard: (id: string) => void;
  /** No tasks at all yet. */
  empty?: { title: string; body: string };
  /** Filters hide every task. */
  noMatches?: string;
}

/** The event page's Tasks tab and the overview card share this row. */
export interface TaskRowData {
  id: string;
  title: string;
  href: string;
  meta: string;
  dueTone: DueTone;
  done: boolean;
}

export interface EventTasksProps {
  title: string;
  summary: string;
  rows: TaskRowData[];
  toggleLabel: (title: string, done: boolean) => string;
  canToggle: boolean;
  busy: string | null;
  problem?: string;
  empty: string;
  add?: NavLink;
  all: NavLink;
  onToggle: (id: string, done: boolean) => void;
}

export interface AttentionCardProps {
  title: string;
  link: NavLink;
  rows: TaskRowData[];
  empty: { body: string; link?: NavLink };
}
