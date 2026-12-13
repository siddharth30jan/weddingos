import "server-only";
import { createHash } from "node:crypto";
import { connectDb } from "../db/connect";
import { RateLimit } from "../models/RateLimit";

export interface Rule {
  key: string;
  limit: number;
  windowSeconds: number;
}

function windowFor(rule: Rule, now: number) {
  const ms = rule.windowSeconds * 1000;
  const start = Math.floor(now / ms) * ms;
  return { id: `${rule.key}:${start}`, end: start + ms };
}

/**
 * Fixed-window counters in MongoDB (ERD 4.4). Each window has its own document,
 * so an old window never blocks a new one, and the TTL index cleans them up.
 */

/** Counts one attempt against each rule. Returns seconds to wait if any is over its limit, else 0. */
export async function hitAll(rules: Rule[]): Promise<number> {
  // Callers may check limits before anything else has opened the database (public link pages).
  await connectDb();
  const now = Date.now();
  const waits = await Promise.all(
    rules.map(async (rule) => {
      const w = windowFor(rule, now);
      const doc = await RateLimit.findOneAndUpdate(
        { key: w.id },
        { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(w.end) } },
        { upsert: true, new: true },
      );
      return doc.count > rule.limit ? Math.ceil((w.end - now) / 1000) : 0;
    }),
  );
  return Math.max(0, ...waits);
}

/** Checks without counting (used by sign-in, which only counts failures). */
export async function waitIfLimited(rules: Rule[]): Promise<number> {
  const now = Date.now();
  const waits = await Promise.all(
    rules.map(async (rule) => {
      const w = windowFor(rule, now);
      const doc = await RateLimit.findOne({ key: w.id }).lean();
      return doc && doc.count >= rule.limit ? Math.ceil((w.end - now) / 1000) : 0;
    }),
  );
  return Math.max(0, ...waits);
}

/** Emails are hashed in rate-limit keys so the counters store no personal data. */
export function emailKey(prefix: string, email: string): string {
  return `${prefix}:email:${createHash("sha256").update(email).digest("hex").slice(0, 32)}`;
}

/**
 * The caller's IP. On Vercel, `x-real-ip` is set by the platform and cannot be forged
 * (review 03 #6); `x-forwarded-for` is the fallback for other hosts and local dev.
 * IPv6 addresses are grouped by /64, since one user usually controls a whole /64.
 */
export function clientIp(request: Request): string {
  const raw =
    request.headers.get("x-real-ip")?.trim() ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";
  if (raw.includes(":")) return raw.split(":").slice(0, 4).join(":") + "::/64";
  return raw;
}
