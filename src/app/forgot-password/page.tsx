import type { Metadata } from "next";
import { Suspense } from "react";
import { FreshOnReturn } from "@/containers/auth/FreshOnReturn";
import { ForgotPasswordContainer } from "@/containers/auth/ForgotPasswordContainer";
import { safeNext } from "@/lib/routes";

export const metadata: Metadata = { title: "Forgot password · WeddingOS" };

type SearchParams = Promise<{ next?: string | string[] }>;

/** Reads `?next=` (a member-invite join link) so the reset can bring the person back to it. */
async function ForgotWithNext({ searchParams }: { searchParams: SearchParams }) {
  const { next } = await searchParams;
  return <ForgotPasswordContainer next={safeNext(next)} />;
}

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return (
    <FreshOnReturn>
      <Suspense fallback={null}>
        <ForgotWithNext searchParams={searchParams} />
      </Suspense>
    </FreshOnReturn>
  );
}
