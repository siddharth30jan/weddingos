import "server-only";
import { RateLimit } from "../models/RateLimit";

/**
 * Fixed-window counter in MongoDB (ERD 4.4). Each window has its own document,
 * so an old window never blocks a new one, and the TTL index cleans them up.
 * Returns the seconds to wait when over the limit, or 0.
 */
export async function hit(key: string, limit: number, windowSeconds: number): Promise<number> {
  const windowMs = windowSeconds * 1000;
  const now = Date.now();
  const windowStart = Math.floor(now / windowMs) * windowMs;
  const windowEnd = windowStart + windowMs;
  const doc = await RateLimit.findOneAndUpdate(
    { key: `${key}:${windowStart}` },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(windowEnd) } },
    { upsert: true, new: true },
  );
  return doc.count > limit ? Math.ceil((windowEnd - now) / 1000) : 0;
}

/** Checks several limits; returns the longest wait if any is exceeded. */
export async function hitAll(rules: { key: string; limit: number; windowSeconds: number }[]): Promise<number> {
  const waits = await Promise.all(rules.map((r) => hit(r.key, r.limit, r.windowSeconds)));
  return Math.max(0, ...waits);
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}
