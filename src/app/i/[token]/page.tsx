import type { Metadata } from "next";
import { Suspense } from "react";
import { InvitationGateContainer } from "@/containers/invitation/InvitationGateContainer";

// A family's private page: never indexed, and the link isn't sent on to other sites.
export const metadata: Metadata = { title: "You're invited", robots: { index: false, follow: false }, referrer: "no-referrer" };

type Search = { step?: string | string[] };

export default function Page({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<Search> }) {
  // Reads the household behind the link, so it renders per request inside Suspense.
  return (
    <Suspense fallback={null}>
      <InvitationGateContainer params={params} searchParams={searchParams} />
    </Suspense>
  );
}
