import "server-only";
import { NextResponse } from "next/server";
import type { ZodType } from "zod";

// Auth responses must never be cached by browsers or proxies.
const NO_STORE = { "Cache-Control": "no-store" };

/** API Reference section 1: `{ "data": ... }` on success. */
export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status, headers: NO_STORE });
}

export function noContent(status: 202 | 204 = 204) {
  return new NextResponse(null, { status, headers: NO_STORE });
}

/** API Reference section 1: `{ "error": { code, message, details } }`. */
export function fail(
  status: number,
  code: string,
  message: string,
  options: { details?: Record<string, unknown>; headers?: Record<string, string> } = {},
) {
  return NextResponse.json(
    { error: { code, message, ...(options.details ? { details: options.details } : {}) } },
    { status, headers: { ...NO_STORE, ...options.headers } },
  );
}

/**
 * Blocks requests started by another site (login CSRF, review 03 #5). Browsers send
 * Sec-Fetch-Site on every request; older ones send Origin, which must match the host.
 * Non-browser clients (curl, Postman) send neither and are allowed.
 */
export function crossSiteBlocked(request: Request): NextResponse | null {
  const site = request.headers.get("sec-fetch-site");
  if (site) {
    return site === "same-origin" || site === "none" ? null : fail(403, "cross_site", "Request blocked");
  }
  const origin = request.headers.get("origin");
  if (!origin) return null;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host ? null : fail(403, "cross_site", "Request blocked");
  } catch {
    return fail(403, "cross_site", "Request blocked");
  }
}

/**
 * Shared front door for JSON POST endpoints: same-site check, JSON content type (415),
 * parseable body (400), then the schema (422 with one message per field).
 */
export async function parseJsonBody<T>(
  request: Request,
  schema: ZodType<T>,
): Promise<{ data: T; response?: undefined } | { data?: undefined; response: NextResponse }> {
  const blocked = crossSiteBlocked(request);
  if (blocked) return { response: blocked };

  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return { response: fail(415, "unsupported_media_type", "Send JSON with Content-Type: application/json") };
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { response: fail(400, "bad_request", "The request body is not valid JSON") };
  }

  const parsed = schema.safeParse(body);
  if (parsed.success) return { data: parsed.data };

  const details: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const field = String(issue.path[0] ?? "body");
    details[field] ??= issue.message;
  }
  return { response: fail(422, "validation_error", "Some fields need attention", { details }) };
}

/** Logs the real error and returns a generic 500, so internals never reach the client. */
export function serverError(err: unknown, where: string) {
  console.error(`[api] ${where}`, err);
  return fail(500, "server_error", "Something went wrong on our side");
}
