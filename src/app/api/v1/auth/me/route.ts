import type { NextRequest } from "next/server";
import { SESSION_COOKIE, userForToken } from "@/server/auth/session";
import { fail, ok, serverError } from "@/server/http/respond";

/** GET /api/v1/auth/me: the signed-in user and their weddings (API 2). Weddings arrive with the workspace feature. */
export async function GET(request: NextRequest) {
  // Read the cookie outside try/catch so Next.js sees this route is per-request, never prerendered.
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  try {
    const user = await userForToken(token);
    if (!user) return fail(401, "not_signed_in", "Sign in to continue");
    return ok({ user, weddings: [] });
  } catch (err) {
    return serverError(err, "me");
  }
}
