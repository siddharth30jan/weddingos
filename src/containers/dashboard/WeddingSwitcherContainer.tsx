"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { routes } from "@/lib/routes";
import { WeddingSwitcher } from "@/presentation/dashboard/WeddingSwitcher";
import { weddingService } from "@/services/weddings";

/** Switches which wedding the dashboard shows, then reloads it. */
export function WeddingSwitcherContainer({ others }: { others: { id: string; title: string }[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function switchTo(id: string) {
    setBusyId(id);
    try {
      await weddingService.setActive(id);
      router.replace(routes.dashboard);
      router.refresh();
    } catch {
      // Stay on the current wedding; nothing changed.
    } finally {
      setBusyId(null);
    }
  }

  return <WeddingSwitcher label="Switch wedding" others={others} busyId={busyId} onSwitch={switchTo} />;
}
