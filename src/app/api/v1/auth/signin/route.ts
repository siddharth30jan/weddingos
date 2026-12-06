import { connectDb } from "@/server/db/connect";
import { User, toPublicUser } from "@/server/models/User";
import { burnPasswordCheck, verifyPassword } from "@/server/auth/password";
import { signInSchema } from "@/server/auth/schemas";
import { createSession, setSessionCookie } from "@/server/auth/session";
import { clientIp, hitAll } from "@/server/auth/rateLimit";
import { fail, ok, readJson, serverError, validationFailed } from "@/server/http/respond";

/** POST /api/v1/auth/signin (API 2). 5 attempts per email and 20 per IP every 15 minutes (ERD 4.4). */
export async function POST(request: Request) {
  try {
    const parsed = signInSchema.safeParse(await readJson(request));
    if (!parsed.success) return validationFailed(parsed.error);
    const { email, password } = parsed.data;

    await connectDb();
    const wait = await hitAll([
      { key: `signin:email:${email}`, limit: 5, windowSeconds: 900 },
      { key: `signin:ip:${clientIp(request)}`, limit: 20, windowSeconds: 900 },
    ]);
    if (wait) return fail(429, "rate_limited", "Too many sign-in attempts", { headers: { "Retry-After": String(wait) } });

    const user = await User.findOne({ email }).select("+passwordHash");
    const valid = user ? await verifyPassword(password, user.passwordHash) : (await burnPasswordCheck(password), false);
    if (!user || !valid) return fail(401, "invalid_credentials", "That email and password don't match");

    await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } });
    const token = await createSession(user._id, request.headers.get("user-agent"));
    const response = ok({ user: toPublicUser(user) });
    setSessionCookie(response, token);
    return response;
  } catch (err) {
    return serverError(err, "signin");
  }
}
