import "server-only";
import type { NextResponse } from "next/server";

/**
 * Which wedding the dashboard shows, for people in more than one (PRD 3.5). Only an id; every
 * read checks the user is still a member, and falls back to their first wedding otherwise.
 */
export const ACTIVE_WEDDING_COOKIE = "wos_wedding";

export function setActiveWeddingCookie(response: NextResponse, weddingId: string) {
  response.cookies.set(ACTIVE_WEDDING_COOKIE, weddingId, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 365 * 24 * 60 * 60,
  });
}
