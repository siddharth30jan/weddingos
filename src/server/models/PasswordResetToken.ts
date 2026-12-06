import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** Database design 3.3. One hour, single use. */
const passwordResetTokenSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
    usedAt: { type: Date },
  },
  { timestamps: true },
);
passwordResetTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const PasswordResetToken: Model<InferSchemaType<typeof passwordResetTokenSchema>> =
  models.PasswordResetToken ?? model("PasswordResetToken", passwordResetTokenSchema);
