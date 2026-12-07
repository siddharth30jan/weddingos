"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { routes } from "@/lib/routes";
import { SignOutButton } from "@/presentation/shared/SignOutButton";
import { authService } from "@/services/auth";

/**
 * Ends the session, then goes to sign in (or `redirectTo`). Even if the call fails, the user is
 * sent on, since signing in again is the safe next step either way.
 */
export function SignOutContainer({
  variant = "pill",
  redirectTo = routes.signIn,
  label = "Sign out",
}: {
  variant?: "pill" | "link" | "onDark";
  redirectTo?: string;
  label?: string;
}) {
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
    router.replace(redirectTo);
    router.refresh();
  }

  return <SignOutButton label={busy ? "Signing out…" : label} busy={busy} onClick={signOut} variant={variant} />;
}
