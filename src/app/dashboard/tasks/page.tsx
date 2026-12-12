import type { Metadata } from "next";
import { Suspense } from "react";
import { TasksGateContainer } from "@/containers/tasks/TasksGateContainer";

export const metadata: Metadata = { title: "Tasks · WeddingOS" };

type Search = { task?: string | string[]; new?: string | string[]; event?: string | string[] };

export default function Page({ searchParams }: { searchParams: Promise<Search> }) {
  // Reads the session cookie, so it renders per request inside Suspense.
  return (
    <Suspense fallback={null}>
      <TasksGateContainer searchParams={searchParams} />
    </Suspense>
  );
}
