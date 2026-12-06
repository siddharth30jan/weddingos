import type { AlertMessage, FocusRequest, FormField, NavLink, RichText, SubmitButton } from "../auth/types";

export type { AlertMessage, FocusRequest, FormField, NavLink, RichText, SubmitButton };

export type PartnerRole = "bride" | "groom";

export interface OnboardingFormViewProps {
  signedInAs: string;
  signOut: import("react").ReactNode;
  title: string;
  subtitle: string;
  alert?: AlertMessage;
  sections: { couple: string; wedding: string };
  brideField: FormField;
  groomField: FormField;
  role: {
    legend: string;
    value: PartnerRole;
    options: { value: PartnerRole; label: string }[];
    hint: string;
    disabled: boolean;
  };
  story: { label: string; optionalLabel: string; placeholder: string; hint: string; value: string; error?: RichText; disabled: boolean };
  startField: FormField;
  endField: FormField;
  cityField: FormField;
  venueField: FormField;
  defaultsNote: string;
  submit: SubmitButton;
  busy: boolean;
  focusRequest: FocusRequest | null;
  onFieldChange: (name: string, value: string) => void;
  onRoleChange: (role: PartnerRole) => void;
  onSubmit: () => void;
}

export interface PreviewCardProps {
  label: string;
  names: string;
  meta: string;
}

export interface OnboardingDoneViewProps {
  greeting: { start: string; name: string; end: string };
  summary: RichText;
  steps: { title: string; text: string; link: NavLink; tone: "olive" | "terracotta" | "sage" }[];
  primary: NavLink;
  footnote: RichText;
}
