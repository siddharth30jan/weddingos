"use client";

import { useEffect, useRef } from "react";

/**
 * Calls `focus` when `key` changes to a value not handled before (a falsy key means "nothing"). Next keeps visited pages alive
 * and re-runs their effects when they are shown again; without this, coming back to a page would
 * move focus to whatever was focused last time.
 */
export function useFocusOnce(key: number | string | null | undefined, focus: () => void) {
  const handled = useRef<number | string | undefined>(undefined);
  useEffect(() => {
    // No key (0, "", null): nothing to do, and the next real key will be handled.
    if (!key) {
      handled.current = undefined;
      return;
    }
    if (key === handled.current) return;
    handled.current = key;
    focus();
    // `focus` is read fresh on each change of key; it is not a trigger itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}
