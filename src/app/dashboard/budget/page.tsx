import type { Metadata } from "next";
import { Suspense } from "react";
import { BudgetGateContainer } from "@/containers/budget/BudgetGateContainer";

export const metadata: Metadata = { title: "Budget · WeddingOS" };

type Search = { expense?: string | string[] };

export default function Page({ searchParams }: { searchParams: Promise<Search> }) {
  // Reads the session cookie, so it renders per request inside Suspense.
  return (
    <Suspense fallback={null}>
      <BudgetGateContainer searchParams={searchParams} />
    </Suspense>
  );
}
