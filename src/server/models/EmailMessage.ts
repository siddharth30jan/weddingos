import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** Database design 7 (the fields auth emails need; wedding emails add more later). */
const emailMessageSchema = new Schema(
  {
    weddingId: { type: Schema.Types.ObjectId, ref: "Wedding" },
    type: {
      type: String,
      required: true,
      enum: [
        "invitation",
        "reminder",
        "rsvp_confirmation",
        "stream_link",
        "member_invite",
        "password_reset",
        "task_assigned",
        "event_cancelled",
      ],
    },
    to: { type: String, required: true },
    subject: { type: String },
    userId: { type: Schema.Types.ObjectId, ref: "User" },
    // Database design 7: what the email is about.
    taskId: { type: Schema.Types.ObjectId, ref: "Task" },
    householdId: { type: Schema.Types.ObjectId, ref: "Household" },
    status: {
      type: String,
      enum: ["queued", "sent", "delivered", "delayed", "bounced", "complained", "failed"],
      default: "queued",
    },
    statusHistory: [{ status: String, at: Date, _id: false }],
    resendId: { type: String },
    error: { type: String },
    sentAt: { type: Date },
  },
  { timestamps: true },
);
emailMessageSchema.index({ resendId: 1 }, { unique: true, sparse: true });
emailMessageSchema.index({ sentAt: 1 });
emailMessageSchema.index({ weddingId: 1, householdId: 1, type: 1, createdAt: -1 });

export const EmailMessage: Model<InferSchemaType<typeof emailMessageSchema>> =
  models.EmailMessage ?? model("EmailMessage", emailMessageSchema);
