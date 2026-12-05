import type { Metadata } from "next";
import { FreshOnReturn } from "@/containers/auth/FreshOnReturn";
import { SignUpContainer } from "@/containers/auth/SignUpContainer";

export const metadata: Metadata = { title: "Create your account · WeddingOS" };

export default function Page() {
  return (
    <FreshOnReturn>
      <SignUpContainer />
    </FreshOnReturn>
  );
}
