import { normalisePhone } from "@/lib/guestRules";
import { guestsContent } from "./guestsContent";

export interface HouseholdFormValues {
  displayName: string;
  primaryGuestName: string;
  email: string;
  phone: string;
  notes: string;
  invitedEventIds: string[];
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The same rules as the server, so most mistakes show before anything is sent. */
export function validateHousehold(v: HouseholdFormValues, isNew: boolean): Partial<Record<keyof HouseholdFormValues, string>> {
  const e = guestsContent.errors;
  const errors: Partial<Record<keyof HouseholdFormValues, string>> = {};
  if (!v.displayName.trim()) errors.displayName = e.displayName;
  if (isNew && !v.primaryGuestName.trim()) errors.primaryGuestName = e.primaryGuestName;
  if (!v.email.trim()) errors.email = e.emailMissing;
  else if (!EMAIL.test(v.email.trim())) errors.email = e.email;
  if (normalisePhone(v.phone) === null) errors.phone = e.phone;
  if (!v.invitedEventIds.length) errors.invitedEventIds = e.events;
  return errors;
}

export const FIELD_ORDER: (keyof HouseholdFormValues)[] = ["displayName", "primaryGuestName", "email", "phone", "invitedEventIds", "notes"];
