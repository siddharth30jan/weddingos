/**
 * Homepage container. Owns the data and the small amount of front-end logic
 * (initials, bar percentages, step numbering, labels), then hands plain props
 * to the presentation layer. No markup lives here.
 */
import { HomePage, type HomePageProps } from "@/presentation/home/HomePage";
import {
  brand,
  featureTiles,
  galleryPoints,
  guestSteps,
  howItWorksSteps,
  routes,
  sampleMembers,
  sampleWedding,
  sectionLinks,
} from "./homeContent";

/** "Aarav & Meera" → "AM", "Sunita, mother" → "S". */
export function toInitials(name: string): string {
  const parts = name.split(",")[0].split("&").map((p) => p.trim()).filter(Boolean);
  return parts.map((p) => p[0]!.toUpperCase()).join("").slice(0, 2);
}

/** Share of a total as a whole percentage, clamped to 0..100. */
export function toPercent(value: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((value / total) * 100)));
}

export function buildHomePageProps(): HomePageProps {
  const w = sampleWedding;

  return {
    header: { brand, sectionLinks, signInHref: routes.signIn, signUpHref: routes.signUp },
    hero: {
      eyebrow: "ONE WEDDING · ONE WORKSPACE",
      titleStart: "Your wedding,",
      titleEmphasis: "beautifully",
      titleEnd: "organised",
      intro:
        "Events, guests, invitations, budget, vendors and every photo, in one place you share with the people who matter.",
      primaryCta: { href: routes.signUp, label: "Begin planning" },
      secondaryCta: { href: "#how", label: "See how it works" },
      preview: {
        coupleName: w.coupleName,
        countdownLabel: `${w.daysToGo} days to go`,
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
    features: {
      titleStart: "Everything in its place,",
      titleEmphasis: "finally",
      intro: "No more spreadsheets, scattered chats and forgotten phone calls.",
      tiles: featureTiles,
    },
    together: {
      titleStart: "Planned together,",
      titleEmphasis: "beautifully",
      titleEnd: "in control",
      paragraphs: [
        "The two of you own the workspace. Invite parents, siblings and your planner, and decide exactly what each of them can see and change.",
        "An activity feed shows who changed what, and when.",
      ],
      cardTitle: "Workspace members",
      members: sampleMembers.map((m) => ({ ...m, initials: toInitials(m.name) })),
    },
    guests: {
      title: "Graceful for every guest",
      intro:
        "No app and no account. Each family receives one personal link to their invitation, their RSVP and the wedding gallery.",
      steps: guestSteps.map((s, i) => ({ ...s, label: String(i + 1).padStart(2, "0"), tone: "blush" })),
    },
    gallery: {
      title: "Every photo, from every angle",
      intro: "One gallery, seen only by invited families and never public.",
      points: galleryPoints,
    },
    howItWorks: {
      title: "Begin in an evening",
      steps: howItWorksSteps.map((s, i) => ({ ...s, label: String(i + 1) })),
    },
    callToAction: {
      titleStart: "Let's begin your",
      titleEmphasis: "forever",
      titleEnd: "planning",
      intro: "Create your workspace with an email and a password.",
      primaryCta: { href: routes.signUp, label: "Create your workspace" },
      secondaryCta: { href: routes.signIn, label: "Sign in" },
    },
    footer: {
      brand,
      links: [
        { href: "#features", label: "Features" },
        { href: "#guests", label: "Guests" },
        { href: routes.signIn, label: "Sign in" },
      ],
    },
  };
}

export function HomeContainer() {
  return <HomePage {...buildHomePageProps()} />;
}
