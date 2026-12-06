import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardPlaceholderContainer } from "@/containers/dashboard/DashboardPlaceholderContainer";

export const metadata: Metadata = { title: "Dashboard · WeddingOS" };

export default function Page() {
  // Reads the session cookie, so it renders per request inside Suspense.
  return (
    <Suspense fallback={null}>
      <DashboardPlaceholderContainer />
    </Suspense>
  );
}
