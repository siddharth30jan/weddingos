import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/**
 * Database design 4.3. A pending invitation to join a wedding. Only the token's hash is stored.
 * `role` is always "member" for invites sent from Members; invites never grant owner access.
 */
const workspaceInviteSchema = new Schema(
  {
    weddingId: { type: Schema.Types.ObjectId, ref: "Wedding", required: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, lowercase: true, trim: true },
    role: { type: String, required: true, enum: ["member"], default: "member" },
    tokenHash: { type: String, required: true },
    status: { type: String, required: true, enum: ["pending", "accepted", "revoked"], default: "pending" },
    expiresAt: { type: Date, required: true },
    invitedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    sentAt: { type: Date, required: true },
    acceptedBy: { type: Schema.Types.ObjectId, ref: "User" },
    acceptedAt: { type: Date },
  },
  { timestamps: true },
);
workspaceInviteSchema.index({ tokenHash: 1 }, { unique: true });
// One open invite per email per wedding; re-inviting reuses (and re-tokens) it.
workspaceInviteSchema.index(
  { weddingId: 1, email: 1 },
  { unique: true, partialFilterExpression: { status: "pending" } },
);
workspaceInviteSchema.index({ weddingId: 1, status: 1, sentAt: -1 });

export const WorkspaceInvite: Model<InferSchemaType<typeof workspaceInviteSchema>> =
  models.WorkspaceInvite ?? model("WorkspaceInvite", workspaceInviteSchema);
