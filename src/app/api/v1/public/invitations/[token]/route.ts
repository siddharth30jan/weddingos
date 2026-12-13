import { connection, type NextRequest } from "next/server";
import { clientIp, hitAll } from "@/server/auth/rateLimit";
import { invitationFor } from "@/server/guests/rsvp";
import { fail, ok, serverError } from "@/server/http/respond";

type Ctx = { params: Promise<{ token: string }> };

/** Opening invitation links: generous for a family, tight enough to stop someone trying links at random. */
const invitationReadBudget = (ip: string) => ({ key: `invitation:read:ip:${ip}`, limit: 300, windowSeconds: 3600 });

/**
 * GET /api/v1/public/invitations/{token} (API 12.1). No account: the link is the key. Only this
 * household's events and people. 404 for a link that doesn't exist or was replaced.
 */
export async function GET(request: NextRequest, { params }: Ctx) {
  await connection();
  const { token } = await params;
  try {
    const wait = await hitAll([invitationReadBudget(clientIp(request))]);
    if (wait) return fail(429, "rate_limited", "Too many tries. Please wait a little", { headers: { "Retry-After": String(wait) } });
    const invitation = await invitationFor(token);
    return invitation ? ok({ invitation }) : fail(404, "link_not_found", "This invitation link doesn't work");
  } catch (err) {
    return serverError(err, "invitation:get");
  }
}
