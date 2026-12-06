import type { EmphasisTitle, NavLink, RichText } from "../shared/types";

export type { EmphasisTitle, NavLink, RichText };

export interface AuthShellProps {
  brand: string;
  homeHref: string;
  aside: { title: EmphasisTitle; subtitle?: string };
}

/** Extra slots used by onboarding: replace the panel's text, or add something under it. */
export interface AuthShellSlots {
  asideBody?: import("react").ReactNode;
  asideFooter?: import("react").ReactNode;
  /** A wider form column (600px instead of 420px). */
  wide?: boolean;
}

export type AlertTone = "error" | "warning" | "neutral";
export type AlertIcon = "alert" | "lock" | "offline";

export interface AlertMessage {
  tone: AlertTone;
  icon: AlertIcon;
  title: string;
  body: RichText;
}

export interface FormField {
  name: string;
  label: string;
  /** Shown in lighter text after the label, e.g. "optional". */
  optionalLabel?: string;
  type: "text" | "email" | "password" | "date";
  value: string;
  autoComplete: string;
  placeholder?: string;
  /** Shown under the field when there is no error. */
  hint?: string;
  error?: RichText;
  /** A link shown at the end of the label row, e.g. "Forgot password?". */
  labelAside?: NavLink;
  disabled: boolean;
  /** Labels for the show/hide password button. */
  revealLabels?: { show: string; hide: string };
}

export interface SubmitButton {
  label: string;
  icon?: "spinner" | "retry";
  disabled: boolean;
}

export interface FocusRequest {
  name: string;
  /** Changes on every request so the same field can be focused again. */
  key: number;
}

export interface AuthFormViewProps {
  backLink?: NavLink;
  title: string;
  subtitle?: string;
  alert?: AlertMessage;
  fields: FormField[];
  submit: SubmitButton;
  busy: boolean;
  focusRequest: FocusRequest | null;
  footer?: { text: string; link: NavLink };
  note?: string;
  onFieldChange: (name: string, value: string) => void;
  onSubmit: () => void;
}

export interface StatusViewProps {
  icon: "mail" | "clock" | "check";
  tone: "success" | "warning";
  title: string;
  paragraphs: RichText[];
  action: { link: NavLink; variant: "primary" | "secondary" };
  footnote?: { text: RichText; centered: boolean };
  /** Move focus to the heading when the screen appears after an action (not on first page load). */
  focusHeading: boolean;
}
