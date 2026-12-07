/**
 * Server side of /join/[token]: looks the invite up directly (no API round trip) and works out
 * who is looking: signed out, signed in with the invited email, or signed in as someone else.
 */
import { connection } from "next/server";
import { getCurrentUser } from "@/server/auth/session";
import { lookupInvite } from "@/server/members/invites";
import { formatDay } from "@/server/weddings/dates";
import { JoinContainer } from "./JoinContainer";
import { JoinGoneContainer } from "./JoinGoneContainer";

export async function JoinGateContainer({ params }: { params: Promise<{ token: string }> }) {
  await connection(); // per request: the invite and the session
  const { token } = await params;
  const found = await lookupInvite(token);
  if (found.state !== "open") return <JoinGoneContainer couple={found.state === "expired" ? found.couple : null} />;

  const user = await getCurrentUser();
  return (
    <JoinContainer
      token={token}
      invite={{
        couple: found.couple,
        inviter: found.inviterName,
        email: found.email,
        startDate: formatDay(found.dates.startDate),
        endDate: formatDay(found.dates.endDate),
        city: found.dates.city,
        expiresOn: found.expiresOn,
      }}
      viewerEmail={user?.email ?? null}
    />
  );
}
