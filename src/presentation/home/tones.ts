import type { Tone } from "./types";

/** Soft background for cards. */
export const toneTint: Record<Tone, string> = {
  olive: "bg-olive text-cream",
  sage: "bg-sage-tint",
  blush: "bg-blush-tint",
  sand: "bg-sand",
  terracotta: "bg-terracotta",
  gold: "bg-sand",
};

/** Light row background that pairs with a solid avatar of the same tone. */
export const toneRowTint: Record<Tone, string> = {
  olive: "bg-sage-tint",
  sage: "bg-sage-tint",
  blush: "bg-blush-tint",
  terracotta: "bg-blush-tint",
  sand: "bg-sand",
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
  blush: "text-blush-label",
  sand: "text-sand-label",
  terracotta: "text-ink",
  gold: "text-sand-label",
};
