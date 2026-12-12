import type { Metadata } from "next";
import { Suspense } from "react";
import { EventGateContainer } from "@/containers/events/EventGateContainer";

// The tab title becomes the event's name once the page loads.
export const metadata: Metadata = { title: "Event · WeddingOS" };

export default function Page({
  params,
  searchParams,
}: {
  params: Promise<{ eventId: string }>;
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  // Reads the session cookie, so it renders per request inside Suspense.
  return (
    <Suspense fallback={null}>
      <EventGateContainer params={params} searchParams={searchParams} />
    </Suspense>
  );
}
