"use client";

import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Next.js keeps a page's state when you navigate away and back (React Activity).
 * Auth and onboarding forms must not keep typed passwords or old errors, so this
 * remounts its children with fresh state each time the page is hidden.
 *
 * The reset is deferred by one tick and cancelled if the effect immediately runs again:
 * React's development Strict Mode unmounts and remounts once on purpose, and that must
 * not wipe what someone is typing.
 */
export function FreshOnReturn({ children }: { children: ReactNode }) {
  const [visit, setVisit] = useState(0);
  const pendingReset = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (pendingReset.current) {
      clearTimeout(pendingReset.current);
      pendingReset.current = null;
    }
    return () => {
      pendingReset.current = setTimeout(() => {
        pendingReset.current = null;
        setVisit((v) => v + 1);
      }, 0);
    };
  }, []);

  return <Fragment key={visit}>{children}</Fragment>;
}
