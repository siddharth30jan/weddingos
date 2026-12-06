import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** Database design 3.1. */
const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 80 },
    email: { type: String, required: true, lowercase: true, trim: true, unique: true },
    passwordHash: { type: String, required: true, select: false },
    passwordChangedAt: { type: Date },
    lastLoginAt: { type: Date },
  },
  { timestamps: true },
);

export type UserDoc = InferSchemaType<typeof userSchema> & { _id: Schema.Types.ObjectId };

export const User: Model<InferSchemaType<typeof userSchema>> = models.User ?? model("User", userSchema);

/** The public shape returned by the API. Never includes the password hash. */
export function toPublicUser(user: { _id: unknown; name: string; email: string }) {
  return { id: String(user._id), name: user.name, email: user.email };
}
