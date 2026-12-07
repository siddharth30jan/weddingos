import type { Metadata } from "next";
import { Suspense } from "react";
import { FreshOnReturn } from "@/containers/auth/FreshOnReturn";
import { SignUpEntryContainer } from "@/containers/auth/AuthEntryContainers";

export const metadata: Metadata = { title: "Create your account · WeddingOS" };

export default function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  // Reads ?next= (a member-invite join link), so it renders per request inside Suspense.
  return (
    <FreshOnReturn>
      <Suspense fallback={null}>
        <SignUpEntryContainer searchParams={searchParams} />
      </Suspense>
    </FreshOnReturn>
  );
}
