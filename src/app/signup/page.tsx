import type { Metadata } from "next";
import { SignUpContainer } from "@/containers/auth/SignUpContainer";

export const metadata: Metadata = { title: "Create your account · WeddingOS" };

export default function Page() {
  return <SignUpContainer />;
}
