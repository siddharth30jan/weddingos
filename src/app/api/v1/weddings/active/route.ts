import type { NextRequest } from "next/server";
import { z } from "zod";
import { SESSION_COOKIE, userForToken } from "@/server/auth/session";
import { weddingAccessFor } from "@/server/weddings/access";
import { setActiveWeddingCookie } from "@/server/weddings/active";
import { fail, ok, parseJsonBody, serverError } from "@/server/http/respond";

const schema = z.object({ weddingId: z.string({ error: "Choose a wedding" }).max(64) });

/** POST /api/v1/weddings/active (API 3.1): choose which of your weddings the dashboard shows. */
export async function POST(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  try {
    const user = await userForToken(token);
    if (!user) return fail(401, "not_signed_in", "Sign in to continue");
    const body = await parseJsonBody(request, schema);
    if (body.response) return body.response;
    const access = await weddingAccessFor(user, body.data.weddingId);
    if (!access) return fail(404, "not_found", "Wedding not found");
    const response = ok({ weddingId: body.data.weddingId });
    setActiveWeddingCookie(response, body.data.weddingId);
    return response;
  } catch (err) {
    return serverError(err, "weddings:active");
  }
}
