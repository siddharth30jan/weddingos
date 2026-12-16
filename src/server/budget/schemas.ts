import "server-only";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { BUDGET_NOTES_MAX, CATEGORY_MAX, EXPENSE_TITLE_MAX, PAYMENT_METHODS, PAYMENT_NOTE_MAX } from "@/lib/budgetRules";
import { MAX_PAISE } from "@/lib/money";
import { isRealDay } from "@/lib/weddingRules";

const paise = (message: string) =>
  z.number({ error: message }).int(message).min(0, message).max(MAX_PAISE, "That amount is too large");
const eventId = z
  .string()
  .refine((v) => isValidObjectId(v), "Pick an event from the list")
  .nullable();
const category = z
  .string({ error: "Enter a category" })
  .trim()
  .min(1, "Enter a category")
  .max(CATEGORY_MAX, `Use ${CATEGORY_MAX} characters or fewer`);
const notes = z.string().trim().max(BUDGET_NOTES_MAX, `Use ${BUDGET_NOTES_MAX} characters or fewer`);
const version = z.string({ error: "Reload and try again" }).min(1, "Reload and try again");

/** PATCH /weddings/{id}/budget: the couple's own total, or null to clear it. */
export const totalSchema = z.object({ totalPaise: paise("Enter an amount like 25,00,000").nullable() }).strict();

export const allocationSchema = z
  .object({ category, eventId: eventId.default(null), amountPaise: paise("Enter an amount like 2,00,000"), notes: notes.default("") })
  .strict();
export const allocationPatchSchema = z
  .object({ category: category.optional(), eventId: eventId.optional(), amountPaise: paise("Enter an amount like 2,00,000").optional(), notes: notes.optional() })
  .strict();

const title = z
  .string({ error: "Say what it's for" })
  .trim()
  .min(1, "Say what it's for")
  .max(EXPENSE_TITLE_MAX, `Use ${EXPENSE_TITLE_MAX} characters or fewer`);

/** POST /weddings/{id}/expenses. The agreed quote is required (PRD 10.3, 15 Dec 2026). */
export const expenseSchema = z
  .object({
    title,
    category,
    eventId: eventId.default(null),
    committedPaise: paise("Enter the agreed quote"),
    estimatedPaise: paise("Enter an amount like 60,000").nullable().default(null),
    actualPaise: paise("Enter an amount like 68,000").nullable().default(null),
    notes: notes.default(""),
  })
  .strict();

/** PATCH /weddings/{id}/expenses/{expenseId}: any field, plus the version it was read at. */
export const expensePatchSchema = z
  .object({
    version,
    title: title.optional(),
    category: category.optional(),
    eventId: eventId.optional(),
    committedPaise: paise("Enter the agreed quote").optional(),
    estimatedPaise: paise("Enter an amount like 60,000").nullable().optional(),
    actualPaise: paise("Enter an amount like 68,000").nullable().optional(),
    notes: notes.optional(),
  })
  .strict();

/** POST …/expenses/{expenseId}/payments. */
export const paymentSchema = z
  .object({
    version,
    amountPaise: paise("Enter an amount like 50,000").refine((v) => v > 0, "Enter an amount more than zero"),
    paidAt: z.string().refine(isRealDay, "Enter a real date").refine((d) => d >= "2000-01-01", "Enter a date from 2000 onwards"),
    method: z.enum(PAYMENT_METHODS, { error: "Pick how it was paid" }),
    note: z.string().trim().max(PAYMENT_NOTE_MAX, `Use ${PAYMENT_NOTE_MAX} characters or fewer`).default(""),
  })
  .strict();

export type AllocationInput = z.infer<typeof allocationSchema>;
export type AllocationPatch = z.infer<typeof allocationPatchSchema>;
export type ExpenseInput = z.infer<typeof expenseSchema>;
export type ExpensePatch = z.infer<typeof expensePatchSchema>;
export type PaymentInput = z.infer<typeof paymentSchema>;
