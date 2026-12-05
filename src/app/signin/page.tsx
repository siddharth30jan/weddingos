import type { Metadata } from "next";
import { FreshOnReturn } from "@/containers/auth/FreshOnReturn";
import { SignInContainer } from "@/containers/auth/SignInContainer";

export const metadata: Metadata = { title: "Sign in · WeddingOS" };

export default function Page() {
  return (
    <FreshOnReturn>
      <SignInContainer />
    </FreshOnReturn>
  );
}
