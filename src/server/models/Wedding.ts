import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** Database design 4.1 (with the onboarding additions: partner roles, story, venue city). */
const weddingSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    partners: {
      type: [
        {
          _id: false,
          name: { type: String, required: true, trim: true, maxlength: 80 },
          role: { type: String, required: true, enum: ["bride", "groom"] },
        },
      ],
      validate: [(v: unknown[]) => v.length >= 1 && v.length <= 2, "1 or 2 partners"],
    },
    story: { type: String, trim: true, maxlength: 300 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    timezone: { type: String, default: "Asia/Kolkata" },
    currency: { type: String, default: "INR" },
    venue: {
      name: { type: String, trim: true, maxlength: 120 },
      city: { type: String, trim: true, maxlength: 80 },
      address: { type: String, trim: true, maxlength: 300 },
    },
    budget: { totalPaise: { type: Number, min: 0 } },
    invitation: {
      themeKey: { type: String, enum: ["olive_arch", "blush_garden", "terracotta_sun"], default: "olive_arch" },
      headline: String,
      message: String,
      published: { type: Boolean, default: false },
    },
    rsvp: { deadline: Date },
    // Kept in step with the events collection inside the same transaction, so the 30-event
    // limit holds even when two people add an event at the same moment.
    eventCount: { type: Number, min: 0, default: 0 },
    // V1: one account creates at most one wedding (PRD 3.9). Unique, so even two
    // simultaneous submits can't create two.
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  },
  { timestamps: true },
);

export const Wedding: Model<InferSchemaType<typeof weddingSchema>> = models.Wedding ?? model("Wedding", weddingSchema);
