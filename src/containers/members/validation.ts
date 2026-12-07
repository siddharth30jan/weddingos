/** Instant checks for the invite panel. The API checks the same rules again (it decides). */
import { INVITE_NAME_MAX } from "@/lib/permissions";
import { membersCopy } from "./membersContent";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;
const v = membersCopy.validation;

export function validateInvite(values: { name: string; email: string }): Partial<Record<"name" | "email", string>> {
  const errors: Partial<Record<"name" | "email", string>> = {};
  const name = values.name.trim();
  const email = values.email.trim();
  if (!name) errors.name = v.nameRequired;
  else if (name.length > INVITE_NAME_MAX) errors.name = v.nameTooLong;
  if (!email) errors.email = v.emailRequired;
  else if (!EMAIL_PATTERN.test(email)) errors.email = v.emailInvalid;
  return errors;
}
