import type { Metadata } from "next";
import { Suspense } from "react";
import { OnboardingGateContainer } from "@/containers/onboarding/OnboardingGateContainer";

export const metadata: Metadata = { title: "Create your wedding · WeddingOS" };

export default function Page() {
  // Reads the session cookie, so it renders per request inside Suspense.
  return (
    <Suspense fallback={null}>
      <OnboardingGateContainer />
    </Suspense>
  );
}
