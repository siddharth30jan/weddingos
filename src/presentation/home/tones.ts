import type { Tone } from "./types";

/** Soft background for cards and rows. */
export const toneTint: Record<Tone, string> = {
  olive: "bg-olive text-cream",
  sage: "bg-sage-tint",
  blush: "bg-blush-tint",
  sand: "bg-sand",
  terracotta: "bg-terracotta",
  gold: "bg-sand",
};

/** Solid fill for dots, bars, avatars and numbered circles. */
export const toneSolid: Record<Tone, string> = {
  olive: "bg-olive text-white",
  sage: "bg-sage",
  blush: "bg-blush",
  sand: "bg-sand",
  terracotta: "bg-terracotta",
  gold: "bg-gold",
};

/** Body text colour on a tinted card. */
export const toneBodyText: Record<Tone, string> = {
  olive: "text-on-olive",
  sage: "text-ink-soft",
  blush: "text-ink-soft",
  sand: "text-ink-soft",
  terracotta: "text-ink",
  gold: "text-ink-soft",
};

/** Small label colour inside the stat tiles. */
export const toneLabelText: Record<Tone, string> = {
  olive: "text-on-olive",
  sage: "text-olive-text",
  blush: "text-[#7A3F2A]",
  sand: "text-[#6A5428]",
  terracotta: "text-ink",
  gold: "text-[#6A5428]",
};
