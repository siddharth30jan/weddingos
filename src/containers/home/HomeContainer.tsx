/**
 * Homepage container. Owns the data and the small amount of front-end logic
 * (bar percentages, step numbering, link assembly), then hands plain props
 * to the presentation layer. No markup lives here.
 */
import { HomePage, type HomePageProps } from "@/presentation/home/HomePage";
import {
  brand,
  copy,
  featureTiles,
  galleryPoints,
  guestSteps,
  howItWorksSteps,
  routes,
  sampleMembers,
  sampleWedding,
  sectionLinks,
} from "./homeContent";

/** Share of a total as a whole percentage, clamped to 0..100. */
function toPercent(value: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((value / total) * 100)));
}

function buildHomePageProps(): HomePageProps {
  const w = sampleWedding;
  const signIn = { href: routes.signIn, label: copy.signIn };

  return {
    header: {
      brand,
      sectionLinks,
      signIn,
      signUp: { href: routes.signUp, label: copy.getStarted },
      skipLinkLabel: copy.skipLink,
    },
    hero: {
      eyebrow: copy.hero.eyebrow,
      title: copy.hero.title,
      intro: copy.hero.intro,
      primaryCta: { href: routes.signUp, label: copy.hero.primaryCta },
      secondaryCta: copy.hero.secondaryCta,
      preview: {
        label: copy.hero.previewLabel,
        coupleName: w.coupleName,
        countdownLabel: copy.hero.daysToGo(w.daysToGo),
        stats: [
          { label: "Households", value: String(w.households), tone: "sage" },
          { label: "RSVPs", value: String(w.rsvps), tone: "blush" },
          { label: "Tasks", value: `${w.tasksDone}/${w.tasksTotal}`, tone: "sand" },
        ],
        eventBars: w.eventAttendance.map((e) => ({
          event: e.event,
          count: e.attending,
          percent: toPercent(e.attending, w.invitedGuests),
          tone: e.tone,
        })),
      },
    },
    features: { ...copy.features, tiles: featureTiles },
    together: { ...copy.together, members: sampleMembers },
    guests: {
      ...copy.guests,
      steps: guestSteps.map((s, i) => ({ ...s, label: String(i + 1).padStart(2, "0") })),
    },
    gallery: { ...copy.gallery, points: galleryPoints },
    howItWorks: {
      ...copy.howItWorks,
      steps: howItWorksSteps.map((s, i) => ({ ...s, label: String(i + 1) })),
    },
    callToAction: {
      title: copy.callToAction.title,
      intro: copy.callToAction.intro,
      primaryCta: { href: routes.signUp, label: copy.callToAction.primaryCta },
      secondaryCta: signIn,
    },
    footer: {
      brand,
      navLabel: copy.footerNavLabel,
      links: [...sectionLinks.filter((l) => copy.footerSectionHrefs.includes(l.href)), signIn],
    },
  };
}

export function HomeContainer() {
  return <HomePage {...buildHomePageProps()} />;
}
