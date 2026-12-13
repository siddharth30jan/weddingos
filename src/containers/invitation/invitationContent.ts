/** Words on the guest-facing invitation pages. */
export const invitationContent = {
  card: { eyebrow: "TOGETHER WITH THEIR FAMILIES", invite: "request the pleasure of your company" },
  greeting: {
    eyebrow: "DEAR",
    body: (n: number) =>
      n === 0
        ? "There are no celebrations on your invitation right now. Please check with the couple."
        : n === 1
          ? "We would love to have you with us. You're invited to this celebration."
          : `We would love to have you with us. You're invited to these ${n} celebrations.`,
  },
  rsvpButton: "RSVP for your family",
  changeButton: "View or change our RSVP",
  replyBy: (deadline: string | null) => (deadline ? `Please reply by ${deadline}. You can change it until then.` : "You can change your reply any time."),
  photos: { title: "Photos and videos", body: "After each celebration, we'll email you a link to share your photos." },
  privacy: "This link is just for your family. Please don't share it.",

  rsvp: {
    back: "Back to invitation",
    title: "Who's coming?",
    intro: "Tick the celebrations each person will attend. Add anyone else from your family or friends who is coming with you.",
    mainContact: "Main contact",
    addedByCouple: "Added by the couple",
    addedByFamily: "Added by your family",
    newPerson: "New, not saved yet",
    cantCome: "Can't make it to any",
    remove: "Remove",
    removeLabel: (name: string) => `Remove ${name}`,
    add: "Add a family member or friend",
    addFull: (max: number) => `You've reached ${max} people. Message the couple to add more.`,
    tallyTitle: "YOUR FAMILY'S HEADCOUNT",
    noteLabel: "A note for the couple",
    optional: "(optional)",
    submit: "Send RSVP",
    submitChange: "Save changes",
    sending: "Sending…",
    emailCopy: (email: string) => (email ? `We'll email a copy to ${email}` : ""),
    needsAnswer: (name: string) => `Pick at least one celebration for ${name}, or tick "Can't make it to any"`,
    fixBelow: "Please check the people marked below.",
    changedElsewhere: "Your family's RSVP was just changed from another phone or by the couple. We've kept your answers and added any changes made elsewhere; please check them and send again.",
    closedNow: "RSVPs have just closed.",
    offline: "We couldn't reach the server. Check your connection and try again.",
    tooMany: "Too many changes in a short time. Please wait a few minutes and try again.",
    generic: "Something went wrong on our side. Please try again.",
  },

  sheet: {
    title: "Add someone",
    intro: "A family member or friend coming with you.",
    close: "Close",
    name: "Full name",
    nameMissing: "Enter their name",
    notes: "Food preference or anything we should know",
    optional: "(optional)",
    events: "Which celebrations will they attend?",
    eventsNote: "Only the celebrations your family is invited to are shown.",
    eventsMissing: "Pick at least one celebration",
    submit: (name: string) => (name.trim() ? `Add ${name.trim().split(/\s+/)[0]}` : "Add"),
  },

  done: {
    title: (name: string) => `Thank you, ${name}`,
    declinedTitle: "Thank you for letting us know",
    body: (couple: string) => `${couple} can't wait to celebrate with your family.`,
    declinedBody: (couple: string) => `${couple} will miss you, and they're grateful you replied.`,
    emailSent: (email: string) => `A copy is on its way to ${email}.`,
    emailFailed: "We couldn't send the email copy, but your RSVP is saved.",
    summaryTitle: "YOUR RSVP",
    going: (n: number) => `${n} going`,
    nobody: "Nobody",
    cantMakeIt: (names: string[]) => `${names.join(", ")} can't make it.`,
    change: "Change our RSVP",
    viewInvitation: "View the invitation",
    changeUntil: (deadline: string | null) => (deadline ? `You can make changes until ${deadline}.` : "You can make changes any time."),
    photos: { title: "Photos from the celebrations", body: "After each celebration, we'll email you a link to share your photos. No sign-in needed." },
  },

  closed: {
    badge: (deadline: string | null) => (deadline ? `RSVPS CLOSED ON ${deadline.toUpperCase()}` : "RSVPS CLOSED"),
    title: (city: string) => (city ? `See you in ${city}` : "See you soon"),
    body: "Here's what your family told us. Changes can't be made online any more.",
    noReplyBody: "The RSVP deadline has passed.",
    footnote: (deadline: string | null, couple: string) =>
      `RSVPs ${deadline ? `closed on ${deadline}` : "are closed"}. Please message ${couple.replace(" & ", " or ")} to reply.`,
    help: { title: "Need to change something?", body: (couple: string) => `Please message ${couple.replace(" & ", " or ")} directly and they'll update it for you.` },
  },

  gone: {
    brand: "WeddingOS",
    title: "This invitation link doesn't work",
    body: "It may have been replaced with a new one, or typed incorrectly. Please ask the person who invited you to send it again.",
    privacy: "For your privacy, we don't show any wedding details here.",
  },
};
