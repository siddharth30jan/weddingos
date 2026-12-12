import type { Metadata } from "next";
import { Suspense } from "react";
import { FreshOnReturn } from "@/containers/auth/FreshOnReturn";
import { ResetPasswordContainer } from "@/containers/auth/ResetPasswordContainer";
import { safeNext } from "@/lib/routes";

// The one-time token is in the URL, so never send it on as a referrer.
export const metadata: Metadata = { title: "Choose a new password · WeddingOS", referrer: "no-referrer" };

type SearchParams = Promise<{ token?: string | string[]; next?: string | string[] }>;

/** Reads the one-time token from the emailed link and hands it to the container. */
async function ResetWithToken({ searchParams }: { searchParams: SearchParams }) {
  const { token, next } = await searchParams;
  return (
    <FreshOnReturn>
      <ResetPasswordContainer token={typeof token === "string" && token ? token : null} next={safeNext(next)} />
    </FreshOnReturn>
  );
}

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={null}>
      <ResetWithToken searchParams={searchParams} />
    </Suspense>
  );
}
