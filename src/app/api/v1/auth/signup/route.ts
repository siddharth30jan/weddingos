import { connectDb } from "@/server/db/connect";
import { User, toPublicUser } from "@/server/models/User";
import { hashPassword } from "@/server/auth/password";
import { signUpSchema } from "@/server/auth/schemas";
import { createSession, setSessionCookie } from "@/server/auth/session";
import { clientIp, emailKey, hitAll } from "@/server/auth/rateLimit";
import { fail, ok, parseJsonBody, serverError } from "@/server/http/respond";

/** POST /api/v1/auth/signup: create an account and sign in (API 2). */
export async function POST(request: Request) {
  try {
    const body = await parseJsonBody(request, signUpSchema);
    if (body.response) return body.response;
    const { name, email, password } = body.data;

    await connectDb();
    const wait = await hitAll([
      { key: `signup:ip:${clientIp(request)}`, limit: 10, windowSeconds: 3600 },
      { key: emailKey("signup", email), limit: 5, windowSeconds: 3600 },
    ]);
    if (wait) return fail(429, "rate_limited", "Too many attempts", { headers: { "Retry-After": String(wait) } });

    // PRD 3.3 accepts telling someone an email is already registered at sign-up.
    if (await User.exists({ email })) {
      return fail(409, "email_taken", "An account with this email already exists");
    }

    let user;
    try {
      user = await User.create({ name, email, passwordHash: await hashPassword(password), lastLoginAt: new Date() });
    } catch (err) {
      // Two sign-ups with the same email at once: the unique index catches the second.
      if ((err as { code?: number }).code === 11000) {
        return fail(409, "email_taken", "An account with this email already exists");
      }
      throw err;
    }

    const token = await createSession(user._id, request.headers.get("user-agent"));
    const response = ok({ user: toPublicUser(user) }, 201);
    setSessionCookie(response, token);
    return response;
  } catch (err) {
    return serverError(err, "signup");
  }
}
