/** Turns a failed auth call into what the screen should show. */
import { ApiError, NetworkError } from "@/services/api/errors";
import type { AlertMessage, RichText } from "@/presentation/auth/types";
import { copy } from "./authContent";

export type GeneralProblem = "offline" | "server";

/** Problems that are not about one field: no connection, or a server fault. */
export function generalAlert(problem: GeneralProblem): AlertMessage {
  return problem === "offline"
    ? { tone: "neutral", icon: "offline", ...copy.alerts.offline }
    : { tone: "neutral", icon: "alert", ...copy.alerts.server };
}

export function problemFor(err: unknown): GeneralProblem {
  return err instanceof NetworkError ? "offline" : "server";
}

export function rateLimitSeconds(err: unknown): number | null {
  if (err instanceof ApiError && err.status === 429) return err.retryAfterSeconds ?? 15 * 60;
  return null;
}

export function isApiError(err: unknown, code: string): err is ApiError {
  return err instanceof ApiError && err.code === code;
}

/** 422 responses carry `details` keyed by field name; keep only the fields this form has. */
export function fieldErrorsFrom<F extends string>(err: unknown, fields: F[]): Partial<Record<F, RichText>> | null {
  if (!(err instanceof ApiError) || err.status !== 422 || !err.details) return null;
  const result: Partial<Record<F, RichText>> = {};
  for (const name of fields) {
    const message = err.details[name];
    if (typeof message === "string") result[name] = [message];
  }
  return Object.keys(result).length ? result : null;
}
