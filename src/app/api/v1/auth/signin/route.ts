import { connectDb } from "@/server/db/connect";
import { User, toPublicUser } from "@/server/models/User";
import { burnPasswordCheck, verifyPassword } from "@/server/auth/password";
import { signInSchema } from "@/server/auth/schemas";
import { createSession, setSessionCookie } from "@/server/auth/session";
import { clientIp, emailKey, hitAll, waitIfLimited, type Rule } from "@/server/auth/rateLimit";
import { fail, ok, parseJsonBody, serverError } from "@/server/http/respond";

/**
 * POST /api/v1/auth/signin (API 2). Only failed attempts count: 5 per email and
 * 20 per IP every 15 minutes (ERD 4.4), so signing in normally never locks anyone out.
 */
export async function POST(request: Request) {
  try {
    const body = await parseJsonBody(request, signInSchema);
    if (body.response) return body.response;
    const { email, password } = body.data;

    await connectDb();
    const rules: Rule[] = [
      { key: emailKey("signin", email), limit: 5, windowSeconds: 900 },
      { key: `signin:ip:${clientIp(request)}`, limit: 20, windowSeconds: 900 },
    ];
    const limited = (wait: number) =>
      fail(429, "rate_limited", "Too many sign-in attempts", { headers: { "Retry-After": String(wait) } });

    const wait = await waitIfLimited(rules);
    if (wait) return limited(wait);

    const user = await User.findOne({ email }).select("+passwordHash");
    const valid = user ? await verifyPassword(password, user.passwordHash) : (await burnPasswordCheck(password), false);
    if (!user || !valid) {
      const waitNow = await hitAll(rules);
      return waitNow ? limited(waitNow) : fail(401, "invalid_credentials", "That email and password don't match");
    }

    await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } });
    const token = await createSession(user._id, request.headers.get("user-agent"));
    const response = ok({ user: toPublicUser(user) });
    setSessionCookie(response, token);
    return response;
  } catch (err) {
    return serverError(err, "signin");
  }
}
