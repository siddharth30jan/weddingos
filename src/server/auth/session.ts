import "server-only";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import type { Types } from "mongoose";
import { connectDb } from "../db/connect";
import { Session } from "../models/Session";
import { User, toPublicUser } from "../models/User";
import { hashToken, newToken } from "./tokens";

/** ERD 4.1: HttpOnly, Secure, SameSite=Lax, 30-day sliding expiry. */
export const SESSION_COOKIE = "wos_session";
const SESSION_DAYS = 30;
const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000;
/** Write lastSeenAt / slide the expiry at most once an hour (Database design 3.2). */
const TOUCH_EVERY_MS = 60 * 60 * 1000;

export type PublicUser = ReturnType<typeof toPublicUser>;

/** Creates a session and returns the raw token for the cookie. */
export async function createSession(userId: Types.ObjectId | string, userAgent: string | null) {
  const token = newToken();
  const now = Date.now();
  await Session.create({
    userId,
    tokenHash: hashToken(token),
    expiresAt: new Date(now + SESSION_MS),
    lastSeenAt: new Date(now),
    userAgent: userAgent?.slice(0, 400),
  });
  return token;
}

export function setSessionCookie(response: NextResponse, token: string) {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: true, // browsers accept Secure cookies on http://localhost too
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE, "", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 0 });
}

/** The signed-in user for a raw cookie token, or null. Slides the session forward on use. */
export async function userForToken(token: string | undefined): Promise<PublicUser | null> {
  if (!token) return null;
  await connectDb();
  const session = await Session.findOne({ tokenHash: hashToken(token), expiresAt: { $gt: new Date() } });
  if (!session) return null;
  const user = await User.findById(session.userId);
  if (!user) return null;
  // A session that began before the latest password change is no longer valid (review 03 #9).
  if (user.passwordChangedAt && session.createdAt < user.passwordChangedAt) return null;

  const now = Date.now();
  if (!session.lastSeenAt || now - session.lastSeenAt.getTime() > TOUCH_EVERY_MS) {
    await Session.updateOne(
      { _id: session._id },
      { $set: { lastSeenAt: new Date(now), expiresAt: new Date(now + SESSION_MS) } },
    );
  }
  return toPublicUser(user);
}

/** For server components and route handlers: the user behind the current request's cookie. */
export async function getCurrentUser(): Promise<PublicUser | null> {
  const store = await cookies();
  return userForToken(store.get(SESSION_COOKIE)?.value);
}

export async function deleteSessionByToken(token: string | undefined) {
  if (!token) return;
  await connectDb();
  await Session.deleteOne({ tokenHash: hashToken(token) });
}
