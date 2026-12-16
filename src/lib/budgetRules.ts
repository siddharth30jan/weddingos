/** Budget limits and choices (PRD 10, Database design 8). Shared by the server and the forms. */
export const EXPENSE_TITLE_MAX = 120;
export const CATEGORY_MAX = 40;
export const BUDGET_NOTES_MAX = 500;
export const PAYMENT_NOTE_MAX = 200;
export const MAX_EXPENSES = 1000;
export const MAX_ALLOCATIONS = 200;
export const MAX_PAYMENTS = 50;

/** Suggested categories; people can type their own (PRD 10.2). */
export const DEFAULT_CATEGORIES = ["Venue", "Catering", "Decoration", "Photography", "Entertainment", "Accommodation", "Other"] as const;

export const PAYMENT_METHODS = ["upi", "bank_transfer", "cash", "card", "cheque", "other"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  upi: "UPI",
  bank_transfer: "Bank transfer",
  cash: "Cash",
  card: "Card",
  cheque: "Cheque",
  other: "Other",
};

/** What an expense counts as committed: the final cost once known, else the agreed quote. */
export const committedOf = (e: { committedPaise: number; actualPaise?: number | null }) => e.actualPaise ?? e.committedPaise;
/** Still to pay on one expense, never below zero. */
export const outstandingOf = (e: { committedPaise: number; actualPaise?: number | null; paidPaise: number }) =>
  Math.max(0, committedOf(e) - e.paidPaise);

/** Category names group regardless of case and spacing: "  venue " and "Venue" are one category. */
export const categoryKey = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();
