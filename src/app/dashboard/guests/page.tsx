import type { Metadata } from "next";
import { Suspense } from "react";
import { GuestsGateContainer } from "@/containers/guests/GuestsGateContainer";

export const metadata: Metadata = { title: "Guests & invitations · WeddingOS" };

type Search = { household?: string | string[] };

export default function Page({ searchParams }: { searchParams: Promise<Search> }) {
  // Reads the session cookie, so it renders per request inside Suspense.
  return (
    <Suspense fallback={null}>
      <GuestsGateContainer searchParams={searchParams} />
    </Suspense>
  );
}
