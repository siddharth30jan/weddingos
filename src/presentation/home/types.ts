/**
 * Prop types for the homepage presentation components.
 * Presentation components receive everything through these props and hold no data or logic.
 */

/** Semantic colour names; presentation maps each tone to its own classes (see tones.ts). */
export type Tone = "olive" | "sage" | "blush" | "sand" | "terracotta" | "gold";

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

export interface HeaderProps {
  brand: string;
  sectionLinks: NavLink[];
  signIn: NavLink;
  signUp: NavLink;
  skipLinkLabel: string;
}

export interface StatTile {
  label: string;
  value: string;
  tone: Tone;
}

export interface EventBar {
  event: string;
  count: number;
  /** Width of the filled bar, 0 to 100. Worked out by the container. */
  percent: number;
  tone: Tone;
}

export interface DashboardPreviewData {
  label: string;
  coupleName: string;
  countdownLabel: string;
  stats: StatTile[];
  eventBars: EventBar[];
}

export interface HeroProps {
  eyebrow: string;
  title: EmphasisTitle;
  intro: string;
  primaryCta: NavLink;
  secondaryCta: NavLink;
  preview: DashboardPreviewData;
}

export interface FeatureTile {
  title: string;
  text: string;
  tone: Tone;
}

export interface FeaturesProps {
  title: EmphasisTitle;
  intro: string;
  tiles: FeatureTile[];
}

export interface MemberRow {
  initials: string;
  name: string;
  access: string;
  tone: Tone;
  isOwner: boolean;
}

export interface TogetherProps {
  title: EmphasisTitle;
  paragraphs: string[];
  cardTitle: string;
  members: MemberRow[];
}

export interface GuestStep {
  label: string;
  title: string;
  text: string;
}

export interface GuestsProps {
  title: EmphasisTitle;
  intro: string;
  steps: GuestStep[];
}

export interface GalleryPoint {
  who: string;
  text: string;
  tone: Tone;
}

export interface GalleryProps {
  title: EmphasisTitle;
  intro: string;
  points: GalleryPoint[];
}

export interface HowItWorksStep {
  label: string;
  title: string;
  text: string;
  tone: Tone;
}

export interface HowItWorksProps {
  title: EmphasisTitle;
  steps: HowItWorksStep[];
}

export interface CallToActionProps {
  title: EmphasisTitle;
  intro: string;
  primaryCta: NavLink;
  secondaryCta: NavLink;
}

export interface FooterProps {
  brand: string;
  navLabel: string;
  links: NavLink[];
}
