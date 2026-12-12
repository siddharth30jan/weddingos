import type { EventCardData } from "./types";

/** Date and time badge colours, cycling through the palette like the designs. */
export const toneClass: Record<EventCardData["tone"], { badge: string; sub: string }> = {
  sage: { badge: "bg-sage-tint text-ink", sub: "text-muted" },
  sand: { badge: "bg-sand text-ink", sub: "text-muted" },
  blush: { badge: "bg-blush-tint text-ink", sub: "text-muted" },
  olive: { badge: "bg-olive text-cream", sub: "text-on-olive" },
};
