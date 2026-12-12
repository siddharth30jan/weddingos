import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { EVENT_ADDRESS_MAX, EVENT_DESCRIPTION_MAX, EVENT_NAME_MAX, EVENT_PLACE_MAX, SCHEDULE_MAX, SCHEDULE_TITLE_MAX } from "@/lib/eventRules";

/**
 * Database design 5.1. One event of a wedding (Mehendi, Sangeet…). Times are stored in UTC and
 * shown in the wedding's time zone. The schedule (the event's hour-by-hour plan) is embedded,
 * since it is small and always read with the event.
 */
const eventSchema = new Schema(
  {
    weddingId: { type: Schema.Types.ObjectId, ref: "Wedding", required: true },
    name: { type: String, required: true, trim: true, maxlength: EVENT_NAME_MAX },
    description: { type: String, trim: true, maxlength: EVENT_DESCRIPTION_MAX, default: "" },
    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },
    venue: {
      name: { type: String, trim: true, maxlength: EVENT_PLACE_MAX, default: "" },
      address: { type: String, trim: true, maxlength: EVENT_ADDRESS_MAX, default: "" },
    },
    schedule: {
      type: [
        {
          time: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
          title: { type: String, required: true, trim: true, maxlength: SCHEDULE_TITLE_MAX },
        },
      ],
      default: [],
      validate: [(v: unknown[]) => v.length <= SCHEDULE_MAX, `At most ${SCHEDULE_MAX} schedule rows`],
    },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);
// The master timeline: a wedding's events in time order.
eventSchema.index({ weddingId: 1, startAt: 1 });

export type EventDoc = InferSchemaType<typeof eventSchema> & {
  _id: import("mongoose").Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
};

export const WeddingEvent: Model<InferSchemaType<typeof eventSchema>> = models.Event ?? model("Event", eventSchema);
