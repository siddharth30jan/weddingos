import type { Metadata } from "next";
import { SignInContainer } from "@/containers/auth/SignInContainer";

export const metadata: Metadata = { title: "Sign in · WeddingOS" };

export default function Page() {
  return <SignInContainer />;
}
