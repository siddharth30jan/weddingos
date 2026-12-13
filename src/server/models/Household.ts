import "server-only";
import { Schema, model, models, type InferSchemaType, type Model, type Types } from "mongoose";
import { HOUSEHOLD_NAME_MAX, HOUSEHOLD_NOTES_MAX, RSVP_NOTE_MAX, RSVP_STATUSES } from "@/lib/guestRules";

/**
 * Database design 6.1. One invited household ("Mr. Sharma and Family"): its contact, the events it
 * is invited to, its private invitation link and its RSVP state. Guests are separate documents.
 */
const householdSchema = new Schema(
  {
    weddingId: { type: Schema.Types.ObjectId, ref: "Wedding", required: true },
    displayName: { type: String, required: true, trim: true, maxlength: HOUSEHOLD_NAME_MAX },
    nameLower: { type: String, required: true },
    email: { type: String, trim: true, lowercase: true, default: "" },
    phone: { type: String, trim: true, default: "" },
    invitedEventIds: { type: [{ type: Schema.Types.ObjectId, ref: "Event" }], default: [] },
    invite: {
      // The link itself is never stored: the hash finds the household, and the encrypted copy lets
      // the couple copy the same link again (ERD 6).
      tokenHash: { type: String, required: true },
      tokenEnc: { type: String, required: true },
      issuedAt: { type: Date, required: true },
    },
    rsvp: {
      status: { type: String, enum: RSVP_STATUSES, default: "not_responded" },
      firstRespondedAt: Date,
      lastRespondedAt: Date,
      /** Set by the couple: this household may edit after the deadline. */
      reopenedAt: Date,
      note: { type: String, trim: true, maxlength: RSVP_NOTE_MAX, default: "" },
    },
    /** The invitation email (PRD 8.3): sent automatically when the household is added. */
    invitation: {
      status: { type: String, enum: ["not_sent", "sent", "failed"], default: "not_sent" },
      lastSentAt: Date,
      /** The address it was last sent to: a changed email shows as not sent yet. */
      sentTo: { type: String, default: "" },
      lastAttemptAt: Date,
      attempts: { type: Number, default: 0 },
    },
    notes: { type: String, trim: true, maxlength: HOUSEHOLD_NOTES_MAX, default: "" },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);
householdSchema.index({ "invite.tokenHash": 1 }, { unique: true });
householdSchema.index({ weddingId: 1, "rsvp.status": 1, nameLower: 1 });
householdSchema.index({ weddingId: 1, nameLower: 1 });

export type HouseholdDoc = InferSchemaType<typeof householdSchema> & { _id: Types.ObjectId; createdAt?: Date; updatedAt?: Date };

export const Household: Model<InferSchemaType<typeof householdSchema>> = models.Household ?? model("Household", householdSchema);
