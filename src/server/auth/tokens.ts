import "server-only";
import { createHash, randomBytes } from "node:crypto";

/** A random 32-byte token, URL-safe. Sent to the browser or emailed; never stored as is. */
export function newToken(): string {
  return randomBytes(32).toString("base64url");
}

/** What the database stores and looks up by. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
