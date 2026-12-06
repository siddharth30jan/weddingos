import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** Database design 4.2. Owners are the bride and groom only (at most 2 per wedding). */
const workspaceMemberSchema = new Schema(
  {
    weddingId: { type: Schema.Types.ObjectId, ref: "Wedding", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, required: true, enum: ["owner", "member"] },
    /** For owners: which partner this account is. */
    partnerRole: {
      type: String,
      enum: ["bride", "groom"],
      required: [
        function (this: { role?: string }) {
          return this.role === "owner";
        },
        "Owners must be the bride or the groom",
      ],
    },
    preset: { type: String, enum: ["family", "planner", "viewer", "custom"] },
    permissions: { type: Schema.Types.Mixed, default: {} },
    invitedBy: { type: Schema.Types.ObjectId, ref: "User" },
    joinedAt: { type: Date, default: Date.now },
  },
  { timestamps: true, minimize: false },
);
workspaceMemberSchema.index({ weddingId: 1, userId: 1 }, { unique: true });
workspaceMemberSchema.index({ userId: 1 });
// Owners are the bride and the groom: at most one of each per wedding (PRD 3.1).
workspaceMemberSchema.index(
  { weddingId: 1, partnerRole: 1 },
  { unique: true, partialFilterExpression: { role: "owner" } },
);
export const WorkspaceMember: Model<InferSchemaType<typeof workspaceMemberSchema>> =
  models.WorkspaceMember ?? model("WorkspaceMember", workspaceMemberSchema);
