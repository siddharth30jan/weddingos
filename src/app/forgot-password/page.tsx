import type { Metadata } from "next";
import { ForgotPasswordContainer } from "@/containers/auth/ForgotPasswordContainer";

export const metadata: Metadata = { title: "Forgot password · WeddingOS" };

export default function Page() {
  return <ForgotPasswordContainer />;
}
