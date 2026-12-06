import mongoose from "mongoose";
import { connectDb } from "@/server/db/connect";
import { User } from "@/server/models/User";
import { Session } from "@/server/models/Session";
import { PasswordResetToken } from "@/server/models/PasswordResetToken";
import { hashPassword } from "@/server/auth/password";
import { resetPasswordSchema } from "@/server/auth/schemas";
import { hashToken } from "@/server/auth/tokens";
import { createSession, setSessionCookie } from "@/server/auth/session";
import { clientIp, hitAll } from "@/server/auth/rateLimit";
import { fail, noContent, readJson, serverError, validationFailed } from "@/server/http/respond";

/**
 * POST /api/v1/auth/reset-password (API 2, Database design 12.2 #3). In one transaction:
 * mark the token used, set the new password, end every session. Then sign in fresh.
 */
export async function POST(request: Request) {
  try {
    const parsed = resetPasswordSchema.safeParse(await readJson(request));
    if (!parsed.success) return validationFailed(parsed.error);
    const { token, password } = parsed.data;

    await connectDb();
    const wait = await hitAll([{ key: `reset:ip:${clientIp(request)}`, limit: 10, windowSeconds: 900 }]);
    if (wait) return fail(429, "rate_limited", "Too many attempts", { headers: { "Retry-After": String(wait) } });

    const passwordHash = await hashPassword(password);
    const result: { userId?: mongoose.Types.ObjectId } = {};

    const db = await mongoose.startSession();
    try {
      await db.withTransaction(async () => {
        const now = new Date();
        const record = await PasswordResetToken.findOneAndUpdate(
          { tokenHash: hashToken(token), usedAt: { $exists: false }, expiresAt: { $gt: now } },
          { $set: { usedAt: now } },
          { session: db, new: true },
        );
        if (!record) return;
        await User.updateOne({ _id: record.userId }, { $set: { passwordHash, passwordChangedAt: now } }, { session: db });
        await Session.deleteMany({ userId: record.userId }, { session: db });
        result.userId = record.userId as mongoose.Types.ObjectId;
      });
    } finally {
      await db.endSession();
    }

    if (!result.userId) return fail(410, "token_invalid", "This link has expired or was already used");

    const sessionToken = await createSession(result.userId, request.headers.get("user-agent"));
    const response = noContent(204);
    setSessionCookie(response, sessionToken);
    return response;
  } catch (err) {
    return serverError(err, "reset-password");
  }
}
