"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { routes } from "@/lib/routes";
import { SignOutButton } from "@/presentation/shared/SignOutButton";
import { authService } from "@/services/auth";

/** Ends the session, then goes to sign in. Even if the call fails, the user is sent to sign in. */
export function SignOutContainer({ variant = "pill" }: { variant?: "pill" | "link" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    if (busy) return;
    setBusy(true);
    try {
      await authService.signOut();
    } catch {
      // The cookie may already be gone; signing in again is the safe next step either way.
    }
    router.replace(routes.signIn);
    router.refresh();
  }

  return <SignOutButton label={busy ? "Signing out…" : "Sign out"} busy={busy} onClick={signOut} variant={variant} />;
}
