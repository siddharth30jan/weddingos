import { connection, type NextRequest } from "next/server";
import { lookupInvite } from "@/server/members/invites";
import { clientIp, hitAll } from "@/server/auth/rateLimit";
import { formatDay } from "@/server/weddings/dates";
import { fail, ok, serverError } from "@/server/http/respond";

type Ctx = { params: Promise<{ token: string }> };

/**
 * GET /api/v1/invites/{token} (API 3.3): public preview of an invite: the couple, who invited
 * you, the invited email and expiry. 410 when the link is wrong, used, withdrawn or expired.
 */
export async function GET(request: NextRequest, { params }: Ctx) {
  await connection();
  const { token } = await params;
  try {
    const wait = await hitAll([{ key: `invites:preview:ip:${clientIp(request)}`, limit: 60, windowSeconds: 600 }]);
    if (wait) return fail(429, "rate_limited", "Too many requests", { headers: { "Retry-After": String(wait) } });

    const found = await lookupInvite(token);
    if (found.state !== "open") return fail(410, "invite_gone", "This invite has expired or was withdrawn");
    return ok({
      couple: found.couple,
      invitedBy: found.inviterName,
      email: found.email,
      name: found.name,
      role: "member",
      startDate: formatDay(found.dates.startDate),
      endDate: formatDay(found.dates.endDate),
      city: found.dates.city,
      expiresOn: found.expiresOn,
    });
  } catch (err) {
    return serverError(err, "invites:preview");
  }
}
