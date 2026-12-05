"use client";

import { useEffect } from "react";

/** Keeps the browser tab title in step with the screen being shown. */
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · WeddingOS`;
  }, [title]);
}
