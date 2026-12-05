/**
 * All homepage copy and sample data. Wording changes happen here, never in UI code.
 */
import type { NavLink, Tone } from "@/presentation/home/types";

export const routes = {
  signIn: "/signin",
  signUp: "/signup",
} as const;

export const brand = "WeddingOS";

export const sectionLinks: NavLink[] = [
  { href: "#features", label: "Features" },
  { href: "#together", label: "Collaboration" },
  { href: "#guests", label: "Guests" },
  { href: "#gallery", label: "Gallery" },
];

export const copy = {
  skipLink: "Skip to content",
  signIn: "Sign in",
  getStarted: "Get started",
  footerNavLabel: "Footer",
  footerSectionHrefs: ["#features", "#guests"],
  hero: {
    eyebrow: "ONE WEDDING · ONE WORKSPACE",
    title: { start: "Your wedding,", emphasis: "beautifully", end: "organised" },
    intro:
      "Events, guests, invitations, budget, vendors and every photo, in one place you share with the people who matter.",
    primaryCta: "Begin planning",
    secondaryCta: { href: "#how", label: "See how it works" },
    previewLabel: "Example wedding dashboard",
    daysToGo: (days: number) => `${days} days to go`,
  },
  features: {
    title: { start: "Everything in its place,", emphasis: "finally" },
    intro: "No more spreadsheets, scattered chats and forgotten phone calls.",
  },
  together: {
    title: { start: "Planned together,", emphasis: "beautifully", end: "in control" },
    paragraphs: [
      "The two of you own the workspace. Invite parents, siblings and your planner, and decide exactly what each of them can see and change.",
      "An activity feed shows who changed what, and when.",
    ],
    cardTitle: "Workspace members",
  },
  guests: {
    title: { start: "Graceful for every guest" },
    intro:
      "No app and no account. Each family receives one personal link to their invitation, their RSVP and the wedding gallery.",
  },
  gallery: {
    title: { start: "Every photo, from every angle" },
    intro: "One gallery, seen only by invited families and never public.",
  },
  howItWorks: {
    title: { start: "Begin in an evening" },
  },
  callToAction: {
    title: { start: "Let's begin your", emphasis: "forever", end: "planning" },
    intro: "Create your workspace with an email and a password.",
    primaryCta: "Create your workspace",
  },
};

/** Sample wedding shown in the hero card. Illustrative only, not real data. */
export const sampleWedding = {
  coupleName: "Aarav & Meera",
  daysToGo: 68,
  households: 120,
  rsvps: 84,
  tasksDone: 31,
  tasksTotal: 46,
  /** Guests invited to the largest event; bar widths are measured against this. */
  invitedGuests: 245,
  eventAttendance: [
    { event: "Mehendi", attending: 142, tone: "sage" as Tone },
    { event: "Sangeet", attending: 198, tone: "terracotta" as Tone },
    { event: "Ceremony", attending: 231, tone: "olive" as Tone },
  ],
};

export const featureTiles: { title: string; text: string; tone: Tone }[] = [
  { title: "Events", text: "Every function on one timeline, with its own schedule, tasks and budget.", tone: "sage" },
  { title: "Guests & RSVP", text: "Household invitations, event-wise replies and gentle reminders.", tone: "blush" },
  { title: "Invitations", text: "Three refined themes, sent by email or shared on WhatsApp.", tone: "olive" },
  { title: "Tasks", text: "Assign to family or your planner, and see what's overdue.", tone: "sand" },
  { title: "Budget", text: "Allocations, payments and what's outstanding, without judgement.", tone: "sand" },
  { title: "Vendors", text: "Find nearby vendors, compare quotes and track bookings.", tone: "terracotta" },
  { title: "Gallery", text: "Photographer originals, your photos and guests' shots, one album.", tone: "sage" },
  { title: "Live stream", text: "A YouTube Live link for each event, for family far away.", tone: "blush" },
];

export const sampleMembers = [
  { initials: "AM", name: "Aarav & Meera", access: "Owners", tone: "olive" as Tone, isOwner: true },
  { initials: "S", name: "Sunita, mother", access: "Guests, Events", tone: "terracotta" as Tone, isOwner: false },
  { initials: "R", name: "Rohan, brother", access: "Tasks, Vendors", tone: "gold" as Tone, isOwner: false },
  { initials: "P", name: "Wedding planner", access: "All but Budget", tone: "sage" as Tone, isOwner: false },
];

export const guestSteps = [
  { title: "Receive the invitation", text: "By email, or shared on WhatsApp in a single tap." },
  { title: "Reply for each event", text: "Add family members and choose who attends which function." },
  { title: "Share their photos", text: "Scan the QR code on the invitation and upload from any phone." },
];

export const galleryPoints = [
  { who: "Your photographer", text: "uploads full-quality originals through a private link.", tone: "olive" as Tone },
  { who: "The two of you", text: "upload from the dashboard, favourite and download.", tone: "terracotta" as Tone },
  { who: "Your guests", text: "add their shots from a QR code, quick on any phone.", tone: "sage" as Tone },
];

export const howItWorksSteps = [
  { title: "Create your wedding", text: "Add your dates, venue and events.", tone: "olive" as Tone },
  { title: "Invite your people", text: "Bring in family and your planner.", tone: "terracotta" as Tone },
  { title: "Send invitations", text: "Choose a theme and share each family's link.", tone: "sage" as Tone },
  { title: "Watch it come together", text: "Replies, tasks and budget on one dashboard.", tone: "blush" as Tone },
];
