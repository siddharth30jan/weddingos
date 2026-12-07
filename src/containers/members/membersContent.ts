/** Copy for the Members section and the join page (design: "Member invites" page; PRD 3.5, 3.7). */
export const membersCopy = {
  title: "Members",
  subtitle: (count: number, admins: string) =>
    `${count} ${count === 1 ? "person" : "people"} planning. ${admins} ${admins.includes("&") ? "are the admins" : "is the admin"}; everyone else joins as a member.`,
  inviteButton: "Invite someone",

  admins: { title: "Admins", lead: "The bride and groom. Full access, including the budget, members and settings." },
  members: {
    title: "Members",
    lead: "Family, friends and planners. Everyone here has the same member access.",
    empty: "No one yet. Invite your family, friends or planner to help.",
  },
  pending: "Waiting to join",
  partnerLabel: { bride: "Bride", groom: "Groom" },
  roleTag: { owner: "Admin", member: "Member" },
  you: "You",
  justSent: "Just sent",
  joined: (on: string) => `Joined ${on}`,
  invited: (email: string, on: string, expires: string) => `${email} · invited ${on} · expires ${expires}`,
  expired: (on: string) => `Invite expired ${on}`,

  actions: {
    remove: "Remove",
    removing: "Removing…",
    removeQuestion: (name: string) => `Remove ${name.split(/\s+/)[0]}?`,
    keep: "Keep",
    resend: "Resend",
    resending: "Sending…",
    sendNew: "Send a new invite",
    withdraw: "Withdraw",
    withdrawing: "Withdrawing…",
    leave: "Leave this wedding",
    leaving: "Leaving…",
    leaveQuestion: "Leave this wedding? You'll need a new invite to come back.",
  },

  panel: {
    title: "Invite someone to help plan",
    subtitle: "Parents, siblings, friends or your planner.",
    close: "Close",
    name: { label: "Name", placeholder: "Priya Sharma" },
    email: { label: "Email", placeholder: "priya@example.com", hint: "We'll email them a link to join. It works for 7 days." },
    roleNote: {
      strong: "Joins as a member.",
      body: "Members can't see the budget or delete anything, and can never be made admins.",
    },
    /** Shown while the wedding has one admin, so the couple doesn't invite their partner as a member. */
    partnerNote: "Inviting your partner? Wait for the partner invite (coming soon): invites here can't be made admins later.",
    submit: "Send invite",
    submitting: "Sending invite…",
    cancel: "Cancel",
  },

  validation: {
    nameRequired: "Enter their name",
    nameTooLong: "Use 80 characters or fewer",
    emailRequired: "Enter their email address",
    emailInvalid: "Enter a valid email address, like name@example.com",
  },

  notices: {
    sent: (name: string, email: string) => ({
      tone: "success" as const,
      title: `Invite sent to ${name}.`,
      body: `They'll join as a member once they sign up or sign in with ${email}.`,
    }),
    resent: (name: string) => ({
      tone: "success" as const,
      title: `New invite sent to ${name}.`,
      body: "The new link works for 7 days; the old one no longer does.",
    }),
    notSent: (name: string) => ({
      tone: "warning" as const,
      title: `${name}'s invite is saved, but the email didn't go out.`,
      body: "Try Resend under Waiting to join in a little while.",
    }),
    dismiss: "Dismiss",
  },

  aria: {
    remove: (name: string) => `Remove ${name}`,
    resend: (name: string) => `Resend ${name}'s invite`,
    sendNew: (name: string) => `Send ${name} a new invite`,
    withdraw: (name: string) => `Withdraw ${name}'s invite`,
  },

  errors: {
    offline: "You seem to be offline. Check your connection and try again.",
    server: "Something went wrong on our side. Try again in a moment.",
    rateLimited: "You've sent a lot of invites today. Try again tomorrow.",
    gone: "That was already changed by someone else. The list is now up to date.",
  },

  memberNote: (admins: string) => `Want to add someone? Ask ${admins}. Only admins can invite people.`,

  rules: {
    adminTitle: "What members can do",
    adminLead: "The same for every member. It can't be changed per person, and a member can never become an admin.",
    memberTitle: "What you can do",
    memberLead: (admins: string) => `You joined as a member. ${admins}, the admins, handle the rest.`,
    canAdmin: "Members can",
    canMember: "You can",
    cantTitle: "Only admins can",
    can: [
      "See the overview and timeline",
      "Add and edit events",
      "Add and edit tasks, and update tasks assigned to them",
      "Add and edit guests, and send invitations on WhatsApp",
      "Add and edit vendors",
      "See the gallery and upload photos",
      "Watch the live streams",
    ],
    cant: [
      "See or change the budget",
      "Delete anything",
      "Assign tasks, send reminders, publish the invitation",
      "Record vendor payments, manage live-stream links",
      "Invite or remove people, change settings",
    ],
  },

  join: {
    eyebrow: "You're invited to help plan",
    title: (couple: string) => `Join ${couple}'s wedding`,
    body: (inviter: string, email: string) => [`${inviter} invited `, { strong: email }, ". Sign up or sign in with that email to join."],
    canTitle: "You'll join as a member and can",
    chips: ["Add and edit events", "Manage guests and tasks", "Upload photos"],
    budgetNote: (couple: string) => `The budget and settings stay with ${couple}.`,
    signUp: "Create an account to join",
    signIn: "I already have an account",
    expires: (on: string) => `This invite works until ${on}.`,
    joinAs: (email: string) => [`You're signed in as `, { strong: email }, "."],
    join: "Join the wedding",
    joining: "Joining…",
    wrongAccount: (signedIn: string, invited: string) => [
      "You're signed in as ",
      { strong: signedIn },
      ", but this invite is for ",
      { strong: invited },
      ". Sign out, then sign in or sign up with that email.",
    ],
    signOutAndSwitch: "Sign out and switch account",
    goneTitle: "This invite link no longer works",
    goneBody: (couple: string | null) =>
      couple
        ? `It has expired or was withdrawn. Ask ${couple} to send you a new invite.`
        : "It may have expired, been withdrawn, or already been used. Ask the couple to send you a new invite.",
    home: "Go to the homepage",
    failed: "We couldn't add you just now. Try again in a moment.",
  },
};
