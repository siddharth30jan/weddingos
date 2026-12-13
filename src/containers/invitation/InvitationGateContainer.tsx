/** Server side of /i/[token]: looks the household up directly (no API round trip). */
import { headers } from "next/headers";
import { connection } from "next/server";
import { clientIp, hitAll } from "@/server/auth/rateLimit";
import { invitationFor } from "@/server/guests/rsvp";
import { GoneScreen } from "@/presentation/invitation/InvitationScreens";
import { InvitationContainer } from "./InvitationContainer";
import { invitationContent } from "./invitationContent";

type Search = { step?: string | string[] };

export async function InvitationGateContainer({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<Search> }) {
  await connection(); // per request: the household and its answers
  const [{ token }, search, h] = await Promise.all([params, searchParams, headers()]);
  // Same per-IP budget as the API (300 opens an hour); past it the page says the link doesn't work.
  const ip = clientIp({ headers: h } as Request);
  if (await hitAll([{ key: `invitation:read:ip:${ip}`, limit: 300, windowSeconds: 3600 }])) return <GoneScreen {...invitationContent.gone} />;
  const invitation = await invitationFor(token);
  if (!invitation) return <GoneScreen {...invitationContent.gone} />;
  const step = Array.isArray(search.step) ? search.step[0] : search.step;
  return <InvitationContainer token={token} initial={invitation} step={step} />;
}
