import "server-only";
import { Schema, model, models, type InferSchemaType, type Model, type Types } from "mongoose";
import { BUDGET_NOTES_MAX, CATEGORY_MAX, EXPENSE_TITLE_MAX, PAYMENT_METHODS, PAYMENT_NOTE_MAX } from "@/lib/budgetRules";

/**
 * Database design 8.2. One cost: the agreed quote (required since 15 Dec 2026, it also covers
 * the vendor's quotation), an optional estimate and final cost, and its payments. `paidPaise`
 * is the sum of the payments, kept in step in the same write. Outstanding is never stored.
 */
const expenseSchema = new Schema(
  {
    weddingId: { type: Schema.Types.ObjectId, ref: "Wedding", required: true },
    title: { type: String, required: true, trim: true, maxlength: EXPENSE_TITLE_MAX },
    category: { type: String, required: true, trim: true, maxlength: CATEGORY_MAX },
    categoryLower: { type: String, required: true },
    eventId: { type: Schema.Types.ObjectId, ref: "Event" },
    vendorId: { type: Schema.Types.ObjectId, ref: "Vendor" },
    estimatedPaise: { type: Number, min: 0 },
    committedPaise: { type: Number, required: true, min: 0 },
    actualPaise: { type: Number, min: 0 },
    notes: { type: String, trim: true, maxlength: BUDGET_NOTES_MAX, default: "" },
    payments: {
      type: [
        {
          amountPaise: { type: Number, required: true, min: 1 },
          paidAt: { type: Date, required: true },
          method: { type: String, enum: PAYMENT_METHODS, required: true },
          note: { type: String, trim: true, maxlength: PAYMENT_NOTE_MAX, default: "" },
          recordedBy: { type: Schema.Types.ObjectId, ref: "User" },
        },
      ],
      default: [],
    },
    paidPaise: { type: Number, required: true, min: 0, default: 0 },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);
expenseSchema.index({ weddingId: 1, categoryLower: 1 });
expenseSchema.index({ weddingId: 1, eventId: 1 });
expenseSchema.index({ weddingId: 1, createdAt: -1 });

export type ExpenseDoc = InferSchemaType<typeof expenseSchema> & { _id: Types.ObjectId; createdAt?: Date; updatedAt?: Date };
export const Expense: Model<InferSchemaType<typeof expenseSchema>> = models.Expense ?? model("Expense", expenseSchema);
