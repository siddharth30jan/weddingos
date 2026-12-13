import "server-only";
import { Schema, model, models, type InferSchemaType, type Model, type Types } from "mongoose";
import { ATTENDANCE_STATUSES, GUEST_NAME_MAX, GUEST_NOTES_MAX } from "@/lib/guestRules";

/**
 * Database design 6.2. One person of a household, including the primary recipient. Attendance has
 * one entry per event the household is invited to, so per-event headcounts are one query.
 */
const guestSchema = new Schema(
  {
    weddingId: { type: Schema.Types.ObjectId, ref: "Wedding", required: true },
    householdId: { type: Schema.Types.ObjectId, ref: "Household", required: true },
    name: { type: String, required: true, trim: true, maxlength: GUEST_NAME_MAX },
    isPrimary: { type: Boolean, default: false },
    notes: { type: String, trim: true, maxlength: GUEST_NOTES_MAX, default: "" },
    addedBy: { type: String, enum: ["host", "guest"], required: true },
    attendance: {
      type: [
        {
          _id: false,
          eventId: { type: Schema.Types.ObjectId, ref: "Event", required: true },
          status: { type: String, enum: ATTENDANCE_STATUSES, required: true },
          updatedAt: { type: Date, required: true },
        },
      ],
      default: [],
    },
  },
  { timestamps: true },
);
guestSchema.index({ householdId: 1 });
guestSchema.index({ weddingId: 1, householdId: 1 });
guestSchema.index({ weddingId: 1, "attendance.eventId": 1, "attendance.status": 1 });

export type GuestDoc = InferSchemaType<typeof guestSchema> & { _id: Types.ObjectId; createdAt?: Date; updatedAt?: Date };

export const Guest: Model<InferSchemaType<typeof guestSchema>> = models.Guest ?? model("Guest", guestSchema);
