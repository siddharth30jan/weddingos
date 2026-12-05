"use client";

import { Fragment, useEffect, useState, type ReactNode } from "react";

/**
 * Next.js keeps a page's state when you navigate away and back (React Activity).
 * Auth forms must not keep typed passwords or old errors, so this remounts its
 * children with fresh state each time the page is hidden.
 */
export function FreshOnReturn({ children }: { children: ReactNode }) {
  const [visit, setVisit] = useState(0);
  // The cleanup runs when the page is hidden or left; the next showing starts clean.
  useEffect(() => () => setVisit((v) => v + 1), []);
  return <Fragment key={visit}>{children}</Fragment>;
}
