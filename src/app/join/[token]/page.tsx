import type { Metadata } from "next";
import { Suspense } from "react";
import { JoinGateContainer } from "@/containers/members/JoinGateContainer";

export const metadata: Metadata = { title: "Join a wedding · WeddingOS", robots: { index: false, follow: false } };

export default function Page({ params }: { params: Promise<{ token: string }> }) {
  // Reads the invite and the session, so it renders per request inside Suspense.
  return (
    <Suspense fallback={null}>
      <JoinGateContainer params={params} />
    </Suspense>
  );
}
