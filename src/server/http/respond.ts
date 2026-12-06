import "server-only";
import { NextResponse } from "next/server";
import type { ZodError } from "zod";

/** API Reference section 1: `{ "data": ... }` on success. */
export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

export function noContent(status: 202 | 204 = 204) {
  return new NextResponse(null, { status });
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
    { status, headers: options.headers },
  );
}

/** 422 with one message per field, which the forms show under each input. */
export function validationFailed(error: ZodError) {
  const details: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? "body");
    details[field] ??= issue.message;
  }
  return fail(422, "validation_error", "Some fields need attention", { details });
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

/** Logs the real error and returns a generic 500, so internals never reach the client. */
export function serverError(err: unknown, where: string) {
  console.error(`[api] ${where}`, err);
  return fail(500, "server_error", "Something went wrong on our side");
}
