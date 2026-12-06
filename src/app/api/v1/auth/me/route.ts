import type { NextRequest } from "next/server";
import { SESSION_COOKIE, userForToken } from "@/server/auth/session";
import { fail, ok, serverError } from "@/server/http/respond";
import { weddingsForUser } from "@/server/weddings/queries";

/** GET /api/v1/auth/me: the signed-in user and their weddings (API 2). */
export async function GET(request: NextRequest) {
  // Read the cookie outside try/catch so Next.js sees this route is per-request, never prerendered.
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  try {
    const user = await userForToken(token);
    if (!user) return fail(401, "not_signed_in", "Sign in to continue");
    const weddings = await weddingsForUser(user.id);
    return ok({ user, weddings: weddings.map((w) => ({ id: w.id, name: w.name, role: w.role })) });
  } catch (err) {
    return serverError(err, "me");
  }
}
