import type { Metadata } from "next";
import { DashboardPlaceholderContainer } from "@/containers/dashboard/DashboardPlaceholderContainer";

export const metadata: Metadata = { title: "Dashboard · WeddingOS" };

export default function Page() {
  return <DashboardPlaceholderContainer />;
}
