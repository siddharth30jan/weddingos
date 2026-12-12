import type { Metadata } from "next";
import { Suspense } from "react";
import { EventsGateContainer } from "@/containers/events/EventsGateContainer";

export const metadata: Metadata = { title: "Events · WeddingOS" };

type Search = { view?: string | string[]; notice?: string | string[]; name?: string | string[] };

export default function Page({ searchParams }: { searchParams: Promise<Search> }) {
  // Reads the session cookie, so it renders per request inside Suspense.
  return (
    <Suspense fallback={null}>
      <EventsGateContainer searchParams={searchParams} />
    </Suspense>
  );
}
