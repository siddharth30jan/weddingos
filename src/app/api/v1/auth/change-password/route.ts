import type { NextRequest } from "next/server";
import { connectDb } from "@/server/db/connect";
import { User } from "@/server/models/User";
import { Session } from "@/server/models/Session";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { changePasswordSchema } from "@/server/auth/schemas";
import { SESSION_COOKIE, userForToken } from "@/server/auth/session";
import { hashToken } from "@/server/auth/tokens";
import { fail, noContent, readJson, serverError, validationFailed } from "@/server/http/respond";

/** POST /api/v1/auth/change-password (API 2): signed in; signs out every other session. */
export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get(SESSION_COOKIE)?.value;
    const current = await userForToken(token);
    if (!current || !token) return fail(401, "not_signed_in", "Sign in to continue");

    const parsed = changePasswordSchema.safeParse(await readJson(request));
    if (!parsed.success) return validationFailed(parsed.error);

    await connectDb();
    const user = await User.findById(current.id).select("+passwordHash");
    if (!user || !(await verifyPassword(parsed.data.currentPassword, user.passwordHash))) {
      return fail(422, "validation_error", "Some fields need attention", {
        details: { currentPassword: "That isn't your current password" },
      });
    }

    await User.updateOne(
      { _id: user._id },
      { $set: { passwordHash: await hashPassword(parsed.data.newPassword), passwordChangedAt: new Date() } },
    );
    await Session.deleteMany({ userId: user._id, tokenHash: { $ne: hashToken(token) } });
    return noContent();
  } catch (err) {
    return serverError(err, "change-password");
  }
}
