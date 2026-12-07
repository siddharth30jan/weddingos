/** All copy for onboarding (design boards on the "Onboarding" page). */
import { routes } from "@/lib/routes";
import type { AuthShellProps, RichText } from "@/presentation/auth/types";
import { countdownText } from "../shared/countdown";

const NUMBER_WORDS: Record<number, string> = { 2: "Two", 3: "Three", 4: "Four", 5: "Five", 6: "Six", 7: "Seven" };

export const shell: AuthShellProps = {
  brand: "WeddingOS",
  homeHref: routes.home,
  aside: {
    title: { start: "Let's set up", emphasis: "your", end: "wedding." },
    subtitle: "One page, a minute or two. Everything can be changed later in Settings.",
  },
};

export const copy = {
  pageTitle: "Create your wedding",
  doneTitle: "Your wedding is set up",
  signedInAs: (email: string) => `Signed in as ${email}`,
  title: "Create your wedding",
  subtitle: "Tell us about the two of you and the big day.",
  sections: { couple: "The couple", wedding: "The wedding" },
  fields: {
    bride: { label: "Bride's name", placeholder: "Meera Kapoor" },
    groom: { label: "Groom's name", placeholder: "Aarav Mehta" },
    start: { label: "Starts" },
    end: { label: "Ends", hint: "Same day? Leave it as the start date." },
    city: { label: "City", placeholder: "Jodhpur" },
    venue: { label: "Venue", optionalLabel: "optional", placeholder: "Umaid Bhawan Palace" },
  },
  role: {
    legend: "You are the",
    options: [
      { value: "bride" as const, label: "Bride" },
      { value: "groom" as const, label: "Groom" },
    ],
    hint: "The two of you share this account, so your partner signs in with the same email and password.",
  },
  story: {
    label: "About the two of you",
    optionalLabel: "optional",
    placeholder: "How you met, or a line for your guests",
    hint: "Shown on your invitations. Up to 300 characters.",
  },
  defaultsNote: "Times in India (IST) and amounts in rupees (₹). Change either in Settings.",
  submit: "Create wedding",
  submitting: "Creating your wedding…",
  retry: "Try again",
  preview: {
    label: "PREVIEW",
    namesPlaceholder: "Your names",
    metaPlaceholder: "Your dates · your city",
  },
  alerts: {
    fieldsNeedLook: (n: number): { title: string; body: RichText } => ({
      title: n === 1 ? "One detail needs a look." : `${NUMBER_WORDS[n] ?? n} details need a look.`,
      body: ["Fix the highlighted fields and try again."],
    }),
    rateLimited: {
      title: "Too many weddings created today.",
      body: ["Please try again tomorrow."] as RichText,
    },
  },
  validation: {
    brideRequired: "Enter the bride's name",
    groomRequired: "Enter the groom's name",
    nameTooLong: "Use 80 characters or fewer",
    storyTooLong: (n: number) => `Use 300 characters or fewer. You've used ${n}.`,
    startRequired: "Choose the date the wedding starts",
    startInPast: "The wedding can't start in the past",
    startTooFar: (years: number) => `Choose a date within the next ${years} years`,
    endTooLong: (days: number) => `A wedding can last up to ${days} days`,
    endRequired: "Choose the date the wedding ends",
    endBeforeStart: "The end date can't be before the start date",
    cityRequired: "Enter the city",
    cityTooLong: "Use 80 characters or fewer",
    venueTooLong: "Use 120 characters or fewer",
  },
  done: {
    saveTheDate: "SAVE THE DATE",
    greetingStart: "Congratulations,",
    greetingEnd: "!",
    summary: (days: number): RichText => [
      "Your wedding is set up. ",
      { strong: countdownText(days) },
      " Here's what most couples do first. You can do these in any order.",
    ],
    steps: (partner: string) => [
      {
        title: "Add your events",
        text: "Mehendi, Sangeet, the ceremony, each with its own time and place.",
        tone: "olive" as const,
      },
      {
        title: "Invite your family and planner",
        text: `They join as members to help with events, guests and tasks. Share your sign-in with ${partner}.`,
        tone: "terracotta" as const,
      },
      { title: "Start your guest list", text: "Add families, then send invitations when you're ready.", tone: "sage" as const },
    ],
    primary: "Go to your dashboard",
    // Settings is not built yet; this becomes a link to it then.
    footnote: ["Names, dates and venue can be changed anytime in Settings."] as RichText,
  },
};
