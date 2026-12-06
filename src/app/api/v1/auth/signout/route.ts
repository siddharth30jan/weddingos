import type { NextRequest } from "next/server";
import { SESSION_COOKIE, clearSessionCookie, deleteSessionByToken } from "@/server/auth/session";
import { crossSiteBlocked, noContent } from "@/server/http/respond";

/** POST /api/v1/auth/signout: ends this session (API 2). The cookie is cleared even if the database call fails. */
export async function POST(request: NextRequest) {
  const blocked = crossSiteBlocked(request);
  if (blocked) return blocked;
  try {
    await deleteSessionByToken(request.cookies.get(SESSION_COOKIE)?.value);
  } catch (err) {
    console.error("[api] signout", err);
  }
  const response = noContent();
  clearSessionCookie(response);
  return response;
}
