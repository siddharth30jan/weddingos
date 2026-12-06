import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** Database design 11.1. Kept forever in V1. */
const activityLogSchema = new Schema(
  {
    weddingId: { type: Schema.Types.ObjectId, ref: "Wedding", required: true },
    actor: {
      kind: { type: String, enum: ["user", "guest", "photographer", "system"], required: true },
      userId: { type: Schema.Types.ObjectId, ref: "User" },
      name: String,
    },
    module: { type: String, required: true },
    action: { type: String, required: true },
    target: { kind: String, id: Schema.Types.ObjectId, label: String },
    summary: { type: String, required: true },
    meta: { type: Schema.Types.Mixed },
  },
  { timestamps: true },
);
activityLogSchema.index({ weddingId: 1, createdAt: -1 });
activityLogSchema.index({ weddingId: 1, module: 1, createdAt: -1 });

export const ActivityLog: Model<InferSchemaType<typeof activityLogSchema>> =
  models.ActivityLog ?? model("ActivityLog", activityLogSchema);
