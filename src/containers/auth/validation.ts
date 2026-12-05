/**
 * Client-side checks that give instant feedback. The API validates the same rules
 * again (it is the source of truth); these only save a round trip.
 */
import { copy } from "./authContent";

export const PASSWORD_MIN_LENGTH = 8; // PRD 3.3
export const NAME_MAX_LENGTH = 80; // Database design 3.1

const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

const v = copy.validation;

export function validateName(value: string): string | undefined {
  const name = value.trim();
  if (!name) return v.nameRequired;
  if (name.length > NAME_MAX_LENGTH) return v.nameTooLong;
}

export function validateEmail(value: string): string | undefined {
  const email = value.trim();
  if (!email) return v.emailRequired;
  if (!EMAIL_PATTERN.test(email)) return v.emailInvalid;
}

/** Sign in only checks that something was typed; the server decides if it is right. */
export function validateCurrentPassword(value: string): string | undefined {
  if (!value) return v.passwordRequired;
}

export function validateNewPassword(value: string, requiredMessage: string): string | undefined {
  if (!value) return requiredMessage;
  if (value.length < PASSWORD_MIN_LENGTH) return v.passwordTooShort(value.length);
}

export function validateConfirmation(password: string, confirmation: string): string | undefined {
  if (!confirmation) return v.confirmRequired;
  if (password !== confirmation) return v.confirmMismatch;
}

/** The first field, in form order, that has an error. */
export function firstInvalid<F extends string>(errors: Partial<Record<F, unknown>>, order: F[]): F | undefined {
  return order.find((name) => Boolean(errors[name]));
}
