/** All copy for the sign-in, sign-up and password-reset screens (design boards on the "auth" page). */
import { routes } from "@/lib/routes";
import type { AuthShellProps, RichText } from "@/presentation/auth/types";

const brand = "WeddingOS";

export const shells: Record<"signIn" | "signUp" | "recovery" | "welcomeBack", AuthShellProps> = {
  signIn: {
    brand,
    homeHref: routes.home,
    aside: { title: { start: "Your wedding,", emphasis: "beautifully", end: "organised." } },
  },
  signUp: {
    brand,
    homeHref: routes.home,
    aside: {
      title: { start: "One wedding. One workspace.", emphasis: "Everyone", end: "in it." },
      subtitle: "Invite your family and planner once you're in.",
    },
  },
  recovery: {
    brand,
    homeHref: routes.home,
    aside: { title: { start: "It happens.", emphasis: "We'll get you back in." } },
  },
  welcomeBack: {
    brand,
    homeHref: routes.home,
    aside: { title: { start: "Welcome back.", emphasis: "Let's keep planning." } },
  },
};

const resetLink = { href: routes.forgotPassword, label: "reset your password" };

export const revealLabels = { show: "Show password", hide: "Hide password" };

export const copy = {
  fields: {
    name: { label: "Your name", placeholder: "Meera Kapoor" },
    email: { label: "Email", placeholder: "you@example.com" },
    password: { label: "Password", placeholder: "Your password" },
    newPassword: { label: "Password", placeholder: "Create a password", hint: "At least 8 characters." },
    resetPassword: { label: "New password" },
    confirmPassword: { label: "Confirm new password" },
  },

  signIn: {
    title: "Welcome back",
    subtitle: "Sign in to continue planning.",
    forgotLink: { href: routes.forgotPassword, label: "Forgot password?" },
    submit: "Sign in",
    submitting: "Signing in…",
    retry: "Try again",
    lockedSubmit: (time: string) => `Try again in ${time}`,
    footer: { text: "New to WeddingOS?", link: { href: routes.signUp, label: "Create an account" } },
  },

  signUp: {
    title: "Create your account",
    subtitle: "It takes less than a minute.",
    submit: "Create account",
    submitting: "Creating your account…",
    retry: "Try again",
    footer: { text: "Already have an account?", link: { href: routes.signIn, label: "Sign in" } },
  },

  forgot: {
    back: { href: routes.signIn, label: "Back to sign in" },
    title: "Forgot your password?",
    subtitle: "Enter the email you signed up with and we'll send you a link to choose a new one.",
    submit: "Send reset link",
    submitting: "Sending…",
    retry: "Try again",
    sent: {
      title: "Check your email",
      body: (email: string): RichText => [
        "If an account exists for ",
        { strong: email },
        ", we've sent a link to reset your password.",
      ],
      expiry: ["The link works once and expires in 1 hour."] as RichText,
      back: { href: routes.signIn, label: "Back to sign in" },
      footnoteStart: "Didn't get it? Check your spam folder, or ",
      tryAnother: "try another email",
      footnoteEnd: ".",
    },
  },

  reset: {
    title: "Choose a new password",
    submit: "Update password",
    submitting: "Updating…",
    retry: "Try again",
    note: "After you update it, you'll be signed out on your other devices.",
    expired: {
      title: "This link has expired",
      body: [
        "Reset links work only once and expire after 1 hour, to keep your account safe. Request a new one and we'll email it right away.",
      ] as RichText,
      action: { href: routes.forgotPassword, label: "Send a new link" },
      footnote: ["Remembered it? ", { href: routes.signIn, label: "Sign in" }] as RichText,
    },
    done: {
      title: "Password updated",
      body: ["You're signed in. For your security, we've signed you out on every other device."] as RichText,
      action: { href: routes.dashboard, label: "Go to your dashboard" },
      backToInvite: "Back to your invite",
    },
  },

  alerts: {
    invalid: {
      title: "That email and password don't match.",
      body: ["Check them and try again, or ", resetLink, "."] as RichText,
    },
    locked: {
      title: "Too many sign-in attempts.",
      body: (minutes: number): RichText => [
        `To keep your account safe, sign-in is paused for ${minutes} ${minutes === 1 ? "minute" : "minutes"}. You can `,
        resetLink,
        " now instead.",
      ],
    },
    rateLimited: {
      title: "Too many attempts.",
      body: (minutes: number): RichText => [
        `Please wait ${minutes} ${minutes === 1 ? "minute" : "minutes"} and try again.`,
      ],
    },
    offline: {
      title: "We couldn't reach WeddingOS.",
      body: ["Check your internet connection and try again. Nothing you typed has been lost."] as RichText,
    },
    server: {
      title: "Something went wrong on our side.",
      body: ["Please try again in a moment. Nothing you typed has been lost."] as RichText,
    },
  },

  validation: {
    nameRequired: "Enter your name",
    nameTooLong: "Use 80 characters or fewer",
    emailRequired: "Enter your email address",
    emailInvalid: "Enter a valid email address, like name@example.com",
    passwordRequired: "Enter your password",
    newPasswordRequired: "Create a password",
    resetPasswordRequired: "Enter a new password",
    passwordTooShort: (used: number) => `Use at least 8 characters. You've used ${used}.`,
    confirmRequired: "Confirm your new password",
    confirmMismatch: "The passwords don't match",
    emailTaken: [
      "An account with this email already exists. ",
      { href: routes.signIn, label: "Sign in instead" },
      " or ",
      resetLink,
      ".",
    ] as RichText,
  },
};
