import type { FocusRequest } from "../auth/types";
import type { RichText } from "../shared/types";

export interface PersonRowAction {
  label: string;
  /** Full name for screen readers when the visible label is short, e.g. "Resend Priya Sharma's invite". */
  ariaLabel?: string;
  tone: "neutral" | "danger";
  busy?: boolean;
  onClick: () => void;
}

export interface PersonRow {
  id: string;
  initial: string;
  /** One of the palette tints; the view maps it to a colour. */
  tint: "olive" | "blush" | "terracotta" | "gold" | "sage" | "pending";
  name: string;
  /** "You", "Just sent". */
  badge?: string;
  detail: string;
  /** Shown in red instead of `detail`, e.g. "Invite expired 1 Dec". */
  warning?: string;
  tag?: { label: string; tone: "admin" | "member" };
  /** When set, the row asks "Remove Sunita?" with these two buttons instead of its actions. */
  confirm?: { question: string; confirm: PersonRowAction; cancel: PersonRowAction };
  actions: PersonRowAction[];
}

export interface InviteField {
  name: "name" | "email";
  label: string;
  type: "text" | "email";
  value: string;
  placeholder: string;
  autoComplete: string;
  hint?: string;
  error?: string;
}

export interface InvitePanelProps {
  title: string;
  subtitle: string;
  closeLabel: string;
  fields: InviteField[];
  roleNote: { strong: string; body: string };
  submit: { label: string; busy: boolean };
  cancelLabel: string;
  /** A problem that is not about one field (offline, server, rate limit). */
  problem?: string;
  /** An extra line above the buttons, e.g. the partner-invite warning. */
  note?: string;
  busy: boolean;
  focusRequest: FocusRequest | null;
  onChange: (name: "name" | "email", value: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}

export interface RulesCardProps {
  title: string;
  lead: string;
  canTitle: string;
  can: string[];
  cantTitle: string;
  cant: string[];
}

export interface MembersViewProps {
  title: string;
  subtitle: string;
  invite?: { label: string; onOpen: () => void; disabled: boolean };
  panel?: InvitePanelProps;
  /** Success banner, e.g. after an invite is sent. */
  notice?: { tone: "success" | "warning"; title: string; body: string; dismissLabel: string; onDismiss: () => void };
  /** Changes when focus should return to "+ Invite someone" (after the panel closes). */
  inviteFocusKey?: number;
  /** Neutral note, e.g. for members: "Only admins can invite people." */
  note?: string;
  /** An action failed (remove, resend…): shown as an alert above the lists. */
  error?: RichText;
  admins: { title: string; lead: string; rows: PersonRow[] };
  members: { title: string; lead: string; rows: PersonRow[]; empty: string };
  pending?: { title: string; rows: PersonRow[] };
  /** "Leave this wedding" for members; `question` is shown while confirming. */
  leave?: { question?: string; actions: PersonRowAction[] };
  rules: RulesCardProps;
}
