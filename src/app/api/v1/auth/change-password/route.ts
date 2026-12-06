import type { NextRequest } from "next/server";
import { connectDb } from "@/server/db/connect";
import { User } from "@/server/models/User";
import { Session } from "@/server/models/Session";
import { PasswordResetToken } from "@/server/models/PasswordResetToken";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { changePasswordSchema } from "@/server/auth/schemas";
import { SESSION_COOKIE, createSession, setSessionCookie, userForToken } from "@/server/auth/session";
import { hitAll } from "@/server/auth/rateLimit";
import { fail, noContent, parseJsonBody, serverError } from "@/server/http/respond";

/**
 * POST /api/v1/auth/change-password (API 2). Signed in; 5 tries per user every 15 minutes.
 * Ends every session and outstanding reset link, then gives this device a fresh session.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await parseJsonBody(request, changePasswordSchema);
    if (body.response) return body.response;

    const current = await userForToken(request.cookies.get(SESSION_COOKIE)?.value);
    if (!current) return fail(401, "not_signed_in", "Sign in to continue");

    await connectDb();
    const wait = await hitAll([{ key: `change-password:user:${current.id}`, limit: 5, windowSeconds: 900 }]);
    if (wait) return fail(429, "rate_limited", "Too many attempts", { headers: { "Retry-After": String(wait) } });

    const user = await User.findById(current.id).select("+passwordHash");
    if (!user || !(await verifyPassword(body.data.currentPassword, user.passwordHash))) {
      return fail(422, "validation_error", "Some fields need attention", {
        details: { currentPassword: "That isn't your current password" },
      });
    }

    await User.updateOne(
      { _id: user._id },
      { $set: { passwordHash: await hashPassword(body.data.newPassword), passwordChangedAt: new Date() } },
    );
    await Session.deleteMany({ userId: user._id });
    await PasswordResetToken.deleteMany({ userId: user._id, usedAt: { $exists: false } });

    const token = await createSession(user._id, request.headers.get("user-agent"));
    const response = noContent();
    setSessionCookie(response, token);
    return response;
  } catch (err) {
    return serverError(err, "change-password");
  }
}
