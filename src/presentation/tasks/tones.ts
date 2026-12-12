import type { DueTone, Tint } from "./types";

/** Avatar colours and due-date text styles shared by the board, the event tab and the overview. */
export const TINT: Record<Tint, string> = {
  olive: "bg-olive text-white",
  blush: "bg-blush text-ink",
  terracotta: "bg-terracotta text-ink",
  gold: "bg-gold text-ink",
  sage: "bg-sage text-ink",
};
export const DUE_TEXT: Record<DueTone, string> = {
  overdue: "font-semibold text-danger",
  today: "font-semibold text-alert-warn-text",
  soon: "text-ink",
  normal: "text-muted",
  none: "text-hint",
  done: "text-muted",
};
