/** Prop types shared by every feature's presentation components. */

export interface NavLink {
  href: string;
  label: string;
}

/** A heading with one emphasised (italic) phrase: "<start> <emphasis> <end>". */
export interface EmphasisTitle {
  start: string;
  emphasis?: string;
  end?: string;
}

/** One piece of a sentence: plain text, bold text, a link, or an inline button. */
export type RichPart =
  | string
  | { strong: string }
  | { href: string; label: string }
  | { label: string; onClick: () => void };

export type RichText = RichPart[];
