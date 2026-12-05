/**
 * Prop types for the homepage presentation components.
 * Presentation components receive everything through these props and hold no data or logic.
 */

/** Semantic colour names; each presentation component maps a tone to its own classes. */
export type Tone = "olive" | "sage" | "blush" | "sand" | "terracotta" | "gold";

export interface NavLink {
  href: string;
  label: string;
}

export interface HeaderProps {
  brand: string;
  sectionLinks: NavLink[];
  signInHref: string;
  signUpHref: string;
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
  coupleName: string;
  countdownLabel: string;
  stats: StatTile[];
  eventBars: EventBar[];
}

export interface HeroProps {
  eyebrow: string;
  titleStart: string;
  titleEmphasis: string;
  titleEnd: string;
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
  titleStart: string;
  titleEmphasis: string;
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
  titleStart: string;
  titleEmphasis: string;
  titleEnd: string;
  paragraphs: string[];
  cardTitle: string;
  members: MemberRow[];
}

export interface NumberedStep {
  label: string;
  title: string;
  text: string;
  tone: Tone;
}

export interface GuestsProps {
  title: string;
  intro: string;
  steps: NumberedStep[];
}

export interface GalleryPoint {
  who: string;
  text: string;
  tone: Tone;
}

export interface GalleryProps {
  title: string;
  intro: string;
  points: GalleryPoint[];
}

export interface HowItWorksProps {
  title: string;
  steps: NumberedStep[];
}

export interface CallToActionProps {
  titleStart: string;
  titleEmphasis: string;
  titleEnd: string;
  intro: string;
  primaryCta: NavLink;
  secondaryCta: NavLink;
}

export interface FooterProps {
  brand: string;
  links: NavLink[];
}
