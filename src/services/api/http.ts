import { ApiError, NetworkError } from "./errors";

const BASE_URL = "/api/v1";

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/**
 * Calls the WeddingOS REST API (API Reference v1, section 1).
 * Returns the `data` field of a success response; throws ApiError or NetworkError otherwise.
 */
export async function apiRequest<T>(
  method: Method,
  path: string,
  body?: unknown,
  options: { idempotencyKey?: string } = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (options.idempotencyKey) headers["Idempotency-Key"] = options.idempotencyKey;

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      credentials: "same-origin",
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new NetworkError();
  }

  if (response.status === 204 || response.status === 202) return undefined as T;

  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const error = (payload as { error?: { code?: string; message?: string; details?: Record<string, unknown> } } | null)
      ?.error;
    const retryAfter = Number(response.headers.get("Retry-After"));
    throw new ApiError({
      status: response.status,
      code: error?.code ?? "unknown_error",
      message: error?.message ?? response.statusText,
      details: error?.details,
      retryAfterSeconds: Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined,
    });
  }

  // Some success responses have no body (e.g. reset-password: 200 + new cookie).
  if (payload === null) return undefined as T;
  return (payload as { data: T }).data;
}
