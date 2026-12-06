import type { NextRequest } from "next/server";
import { SESSION_COOKIE, clearSessionCookie, deleteSessionByToken } from "@/server/auth/session";
import { noContent, serverError } from "@/server/http/respond";

/** POST /api/v1/auth/signout: ends this session (API 2). Always clears the cookie. */
export async function POST(request: NextRequest) {
  try {
    await deleteSessionByToken(request.cookies.get(SESSION_COOKIE)?.value);
    const response = noContent();
    clearSessionCookie(response);
    return response;
  } catch (err) {
    return serverError(err, "signout");
  }
}
