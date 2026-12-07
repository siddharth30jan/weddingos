import type { NextRequest } from "next/server";
import { acceptInvite } from "@/server/members/invites";
import { setActiveWeddingCookie } from "@/server/weddings/active";
import { SESSION_COOKIE, userForToken } from "@/server/auth/session";
import { hitAll } from "@/server/auth/rateLimit";
import { crossSiteBlocked, fail, ok, serverError } from "@/server/http/respond";

type Ctx = { params: Promise<{ token: string }> };

/**
 * POST /api/v1/invites/{token}/accept (API 3.3): join the wedding as a member. Must be signed in
 * with the invited email (403 `wrong_account`); 410 when the invite is gone. Repeats return 200.
 */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { token } = await params;
  const cookie = request.cookies.get(SESSION_COOKIE)?.value;
  try {
    const blocked = crossSiteBlocked(request);
    if (blocked) return blocked;
    const user = await userForToken(cookie);
    if (!user) return fail(401, "not_signed_in", "Sign in to continue");

    const wait = await hitAll([{ key: `invites:accept:user:${user.id}`, limit: 20, windowSeconds: 3600 }]);
    if (wait) return fail(429, "rate_limited", "Too many attempts", { headers: { "Retry-After": String(wait) } });

    const result = await acceptInvite(token, user);
    if (!result.ok) return fail(result.status, result.code, result.message);
    // Show the wedding they just joined, even if they already had one (review 05 #1).
    const response = ok({ weddingId: result.weddingId });
    setActiveWeddingCookie(response, result.weddingId);
    return response;
  } catch (err) {
    return serverError(err, "invites:accept");
  }
}
