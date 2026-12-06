import { connectDb } from "@/server/db/connect";
import { User } from "@/server/models/User";
import { PasswordResetToken } from "@/server/models/PasswordResetToken";
import { forgotPasswordSchema } from "@/server/auth/schemas";
import { hashToken, newToken } from "@/server/auth/tokens";
import { clientIp, hitAll } from "@/server/auth/rateLimit";
import { sendEmail } from "@/server/email/send";
import { passwordResetEmail } from "@/server/email/templates";
import { appUrl } from "@/server/http/appUrl";
import { fail, noContent, readJson, serverError, validationFailed } from "@/server/http/respond";

const RESET_TTL_MS = 60 * 60 * 1000; // PRD 3.4: one hour

/**
 * POST /api/v1/auth/forgot-password (API 2). Always 202, whether or not the account
 * exists, so the response never reveals which emails are registered.
 */
export async function POST(request: Request) {
  try {
    const parsed = forgotPasswordSchema.safeParse(await readJson(request));
    if (!parsed.success) return validationFailed(parsed.error);
    const { email } = parsed.data;

    await connectDb();
    const wait = await hitAll([
      { key: `forgot:email:${email}`, limit: 5, windowSeconds: 3600 },
      { key: `forgot:ip:${clientIp(request)}`, limit: 20, windowSeconds: 3600 },
    ]);
    if (wait) return fail(429, "rate_limited", "Too many attempts", { headers: { "Retry-After": String(wait) } });

    const user = await User.findOne({ email });
    if (user) {
      // A new link replaces any unused older ones (Database design 3.3).
      await PasswordResetToken.deleteMany({ userId: user._id, usedAt: { $exists: false } });
      const token = newToken();
      await PasswordResetToken.create({
        userId: user._id,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + RESET_TTL_MS),
      });
      const link = `${appUrl(request)}/reset-password?token=${encodeURIComponent(token)}`;
      await sendEmail({
        type: "password_reset",
        to: user.email,
        userId: user._id,
        idempotencyKey: request.headers.get("idempotency-key") ?? undefined,
        ...passwordResetEmail({ name: user.name, link }),
      });
    }
    return noContent(202);
  } catch (err) {
    return serverError(err, "forgot-password");
  }
}
