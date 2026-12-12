import { after } from "next/server";
import { connectDb } from "@/server/db/connect";
import { User } from "@/server/models/User";
import { PasswordResetToken } from "@/server/models/PasswordResetToken";
import { forgotPasswordSchema } from "@/server/auth/schemas";
import { hashToken, newToken } from "@/server/auth/tokens";
import { clientIp, emailKey, hitAll } from "@/server/auth/rateLimit";
import { sendEmail } from "@/server/email/send";
import { passwordResetEmail } from "@/server/email/templates";
import { appUrl } from "@/server/http/appUrl";
import { safeNext } from "@/lib/routes";
import { fail, noContent, parseJsonBody, serverError } from "@/server/http/respond";

const RESET_TTL_MS = 60 * 60 * 1000; // PRD 3.4: one hour
/** A second request within this time reuses the link already sent instead of replacing it. */
const RESEND_GUARD_MS = 60 * 1000;

/**
 * POST /api/v1/auth/forgot-password (API 2). Answers 202 straight away and does the
 * work after the response, so neither the timing nor an error reveals whether the
 * email is registered (review 03 #2).
 */
export async function POST(request: Request) {
  try {
    const body = await parseJsonBody(request, forgotPasswordSchema);
    if (body.response) return body.response;
    const { email } = body.data;
    const next = safeNext(body.data.next);

    await connectDb();
    const wait = await hitAll([
      { key: emailKey("reset", email), limit: 5, windowSeconds: 3600 },
      { key: `reset:ip:${clientIp(request)}`, limit: 20, windowSeconds: 3600 },
    ]);
    if (wait) return fail(429, "rate_limited", "Too many attempts", { headers: { "Retry-After": String(wait) } });

    const baseUrl = appUrl();
    after(() => sendResetLink(email, baseUrl, next).catch((err) => console.error("[api] forgot-password (after)", err)));
    return noContent(202);
  } catch (err) {
    return serverError(err, "forgot-password");
  }
}

async function sendResetLink(email: string, baseUrl: string, next: string | null) {
  const user = await User.findOne({ email });
  if (!user) return;

  // A double click or a retry must not replace the link that was just emailed (review 03 #4).
  const recent = await PasswordResetToken.exists({
    userId: user._id,
    usedAt: { $exists: false },
    createdAt: { $gt: new Date(Date.now() - RESEND_GUARD_MS) },
  });
  if (recent) return;

  // A new link replaces any unused older ones (Database design 3.3).
  await PasswordResetToken.deleteMany({ userId: user._id, usedAt: { $exists: false } });
  const token = newToken();
  const record = await PasswordResetToken.create({
    userId: user._id,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + RESET_TTL_MS),
  });
  await sendEmail({
    type: "password_reset",
    to: user.email,
    userId: user._id,
    idempotencyKey: `password-reset-${String(record._id)}`,
    ...passwordResetEmail({ name: user.name, link: `${baseUrl}/reset-password?token=${encodeURIComponent(token)}${next ? `&next=${encodeURIComponent(next)}` : ""}`,
    }),
  });
}
