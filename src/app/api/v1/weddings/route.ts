import mongoose from "mongoose";
import type { NextRequest } from "next/server";
import { connectDb } from "@/server/db/connect";
import { Wedding } from "@/server/models/Wedding";
import { WorkspaceMember } from "@/server/models/WorkspaceMember";
import { ActivityLog } from "@/server/models/ActivityLog";
import { SESSION_COOKIE, userForToken } from "@/server/auth/session";
import { hitAll } from "@/server/auth/rateLimit";
import { createWeddingSchema } from "@/server/weddings/schemas";
import { parseDay, todayIn } from "@/server/weddings/dates";
import { toPublicWedding } from "@/server/weddings/present";
import { weddingsForUser } from "@/server/weddings/queries";
import { setActiveWeddingCookie } from "@/server/weddings/active";
import { fail, ok, parseJsonBody, serverError } from "@/server/http/respond";
import { MAX_WEDDING_DAYS, MAX_YEARS_AHEAD, WEDDING_TIMEZONE, addDays, addYears } from "@/lib/weddingRules";

/** GET /api/v1/weddings: weddings I belong to (API 3.1). */
export async function GET(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  try {
    const user = await userForToken(token);
    if (!user) return fail(401, "not_signed_in", "Sign in to continue");
    return ok(await weddingsForUser(user.id));
  } catch (err) {
    return serverError(err, "weddings:list");
  }
}

const fieldError = (field: string, message: string) =>
  fail(422, "validation_error", "Some fields need attention", { details: { [field]: message } });

/** First name, kept short so the generated workspace name stays within its 120-character limit. */
const shortFirst = (full: string) => (full.split(/\s+/)[0] ?? full).slice(0, 40);

/**
 * POST /api/v1/weddings: onboarding (API 3.1, PRD 3.9). Creates the wedding, makes the
 * creator an owner and records the activity, in one transaction.
 *
 * - Someone who already belongs to a wedding gets 409 `wedding_exists`.
 * - A repeat submit (double click, retry, second tab) returns the wedding this user already
 *   created, with 200. The unique index on `createdBy` guarantees one even under a race.
 */
export async function POST(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  try {
    const user = await userForToken(token);
    if (!user) return fail(401, "not_signed_in", "Sign in to continue");

    const body = await parseJsonBody(request, createWeddingSchema);
    if (body.response) return body.response;
    const input = body.data;

    // Rules that depend on "today" in the wedding's time zone.
    const today = todayIn(WEDDING_TIMEZONE);
    if (input.startDate < today) return fieldError("startDate", "The wedding can't start in the past");
    if (input.startDate > addYears(today, MAX_YEARS_AHEAD)) {
      return fieldError("startDate", `Choose a date within the next ${MAX_YEARS_AHEAD} years`);
    }
    if (input.endDate > addDays(input.startDate, MAX_WEDDING_DAYS - 1)) {
      return fieldError("endDate", `A wedding can last up to ${MAX_WEDDING_DAYS} days`);
    }

    await connectDb();
    const existing = await existingFor(user.id);
    if (existing) return existing;

    const wait = await hitAll([{ key: `weddings:create:user:${user.id}`, limit: 5, windowSeconds: 86_400 }]);
    if (wait) return fail(429, "rate_limited", "Too many attempts today", { headers: { "Retry-After": String(wait) } });

    const creatorName = input.creatorRole === "bride" ? input.brideName : input.groomName;
    const name = `${shortFirst(input.brideName)} & ${shortFirst(input.groomName)}'s wedding`;

    const session = await mongoose.startSession();
    let weddingId: mongoose.Types.ObjectId | undefined;
    try {
      await session.withTransaction(async () => {
        weddingId = undefined; // the driver may retry; start each attempt clean
        const [wedding] = await Wedding.create(
          [
            {
              name,
              partners: [
                { name: input.brideName, role: "bride" },
                { name: input.groomName, role: "groom" },
              ],
              story: input.story || undefined,
              startDate: parseDay(input.startDate),
              endDate: parseDay(input.endDate),
              timezone: WEDDING_TIMEZONE,
              currency: "INR",
              venue: { name: input.venueName || undefined, city: input.city },
              createdBy: user.id,
            },
          ],
          { session },
        );
        await WorkspaceMember.create(
          [{ weddingId: wedding._id, userId: user.id, role: "owner", partnerRole: input.creatorRole }],
          { session },
        );
        await ActivityLog.create(
          [
            {
              weddingId: wedding._id,
              actor: { kind: "user", userId: user.id, name: creatorName },
              module: "wedding",
              action: "created",
              target: { kind: "wedding", id: wedding._id, label: name },
              summary: `${creatorName} created the wedding`,
            },
          ],
          { session },
        );
        weddingId = wedding._id;
      });
    } catch (err) {
      // A simultaneous submit won the race on the unique createdBy index: return its wedding.
      if ((err as { code?: number }).code === 11000) {
        const raced = await existingFor(user.id);
        if (raced) return raced;
      }
      throw err;
    } finally {
      await session.endSession();
    }

    const created = weddingId ? await Wedding.findById(weddingId).lean() : null;
    if (!created) throw new Error("Wedding was not created");
    const response = ok({ wedding: toPublicWedding(created, { role: "owner", partnerRole: input.creatorRole }) }, 201);
    setActiveWeddingCookie(response, String(created._id));
    return response;
  } catch (err) {
    return serverError(err, "weddings:create");
  }
}

/** The response for a user who already has a wedding: their own (200) or someone else's (409). */
async function existingFor(userId: string) {
  const own = await Wedding.findOne({ createdBy: userId }).lean();
  if (own) {
    const membership = await WorkspaceMember.findOne({ weddingId: own._id, userId }).lean();
    return ok({ wedding: toPublicWedding(own, { role: "owner", partnerRole: membership?.partnerRole }) });
  }
  if (await WorkspaceMember.exists({ userId })) {
    return fail(409, "wedding_exists", "You already belong to a wedding");
  }
  return null;
}
