import "server-only";
import { Schema, model, models, type InferSchemaType, type Model, type Types } from "mongoose";
import { BUDGET_NOTES_MAX, CATEGORY_MAX } from "@/lib/budgetRules";

/** Database design 8.1: money set aside for a category, for one event or the whole wedding. */
const allocationSchema = new Schema(
  {
    weddingId: { type: Schema.Types.ObjectId, ref: "Wedding", required: true },
    category: { type: String, required: true, trim: true, maxlength: CATEGORY_MAX },
    categoryLower: { type: String, required: true },
    eventId: { type: Schema.Types.ObjectId, ref: "Event" },
    amountPaise: { type: Number, required: true, min: 0 },
    notes: { type: String, trim: true, maxlength: BUDGET_NOTES_MAX, default: "" },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);
allocationSchema.index({ weddingId: 1, categoryLower: 1 });
allocationSchema.index({ weddingId: 1, eventId: 1 });

export type AllocationDoc = InferSchemaType<typeof allocationSchema> & { _id: Types.ObjectId; createdAt?: Date; updatedAt?: Date };
export const BudgetAllocation: Model<InferSchemaType<typeof allocationSchema>> = models.BudgetAllocation ?? model("BudgetAllocation", allocationSchema);
