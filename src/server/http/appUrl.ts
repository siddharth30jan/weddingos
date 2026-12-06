import "server-only";

/**
 * Base URL for links in emails. Never taken from request headers, which a client
 * can forge to point a reset link at another site (review 03 #1). Order:
 * APP_URL, then Vercel's own variables, then the Codespace's forwarded address
 * or localhost in development. Production without one of these refuses to send.
 */
export function appUrl(): string {
  const strip = (u: string) => u.replace(/\/$/, "");
  if (process.env.APP_URL) return strip(process.env.APP_URL);
  if (process.env.VERCEL_ENV === "production" && process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  if (process.env.NODE_ENV === "development") {
    const { CODESPACE_NAME, GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN, PORT } = process.env;
    if (CODESPACE_NAME && GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN) {
      return `https://${CODESPACE_NAME}-${PORT ?? "3000"}.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}`;
    }
    return `http://localhost:${PORT ?? "3000"}`;
  }
  throw new Error("APP_URL is not set");
}
