import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { invitationRoute } from "@/lib/routes";
import { hashToken, newToken } from "../auth/tokens";
import { appUrl } from "../http/appUrl";

/**
 * Household invitation links (PRD 8.5, ERD 6). The link's token is random and unguessable; the
 * database keeps its SHA-256 hash (to find the household) and an AES-256-GCM encrypted copy (so the
 * couple can copy or re-send the same link). The key comes from TOKEN_ENCRYPTION_KEY, or, when that
 * is not set, from the database URI, which a leaked backup does not contain. If the key changes,
 * old copies can't be read and the couple makes a new link; the links themselves keep working.
 */
function key(): Buffer {
  const secret = process.env.TOKEN_ENCRYPTION_KEY || process.env.MONGODB_URI;
  if (!secret) throw new Error("TOKEN_ENCRYPTION_KEY or MONGODB_URI must be set");
  return createHash("sha256").update(`weddingos:household-link:v1:${secret}`).digest();
}

export function encryptToken(token: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), data.toString("base64url")].join(".");
}

/** The original token, or null when the copy can't be read (the key changed). */
export function decryptToken(stored: string): string | null {
  try {
    const [version, iv, tag, data] = stored.split(".");
    if (version !== "v1" || !iv || !tag || !data) return null;
    const decipher = createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64url"));
    decipher.setAuthTag(Buffer.from(tag, "base64url"));
    return Buffer.concat([decipher.update(Buffer.from(data, "base64url")), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

/** A fresh link: the token for the URL and what the household document stores. */
export function issueLink() {
  const token = newToken();
  return { token, invite: { tokenHash: hashToken(token), tokenEnc: encryptToken(token), issuedAt: new Date() } };
}

export const invitationUrl = (token: string) => `${appUrl()}${invitationRoute(token)}`;

/** Tokens are 43 URL-safe characters; anything else can't be a link of ours. */
export const looksLikeToken = (token: string) => /^[A-Za-z0-9_-]{40,60}$/.test(token);
