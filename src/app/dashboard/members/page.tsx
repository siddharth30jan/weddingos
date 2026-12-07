import type { Metadata } from "next";
import { Suspense } from "react";
import { MembersGateContainer } from "@/containers/members/MembersGateContainer";

export const metadata: Metadata = { title: "Members · WeddingOS" };

export default function Page() {
  // Reads the session cookie, so it renders per request inside Suspense.
  return (
    <Suspense fallback={null}>
      <MembersGateContainer />
    </Suspense>
  );
}
