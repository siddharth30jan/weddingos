"use client";

import { routes } from "@/lib/routes";
import { AuthShell } from "@/presentation/auth/AuthShell";
import { StatusView } from "@/presentation/auth/StatusView";
import { shells } from "../auth/authContent";
import { membersCopy } from "./membersContent";

/** A join link that is wrong, used, withdrawn or expired (design: "Join a wedding · invite expired"). */
export function JoinGoneContainer({ couple }: { couple: string | null }) {
  const j = membersCopy.join;
  return (
    <AuthShell {...shells.signUp}>
      <StatusView
        icon="clock"
        tone="warning"
        title={j.goneTitle}
        paragraphs={[[j.goneBody(couple)]]}
        action={{ link: { href: routes.home, label: j.home }, variant: "secondary" }}
        focusHeading={false}
      />
    </AuthShell>
  );
}
