import "server-only";

function escape(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function passwordResetEmail({ name, link }: { name: string; link: string }) {
  const subject = "Reset your WeddingOS password";
  const text = `Hi ${name},\n\nUse this link to choose a new password. It works once and expires in 1 hour:\n${link}\n\nIf you didn't ask for this, you can ignore this email.\n\nWeddingOS`;
  const html = `<div style="font-family:Inter,Arial,sans-serif;color:#2B2A24;max-width:480px">
<p>Hi ${escape(name)},</p>
<p>Use the button below to choose a new password. It works once and expires in 1 hour.</p>
<p><a href="${escape(link)}" style="display:inline-block;background:#4E5B30;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:600">Choose a new password</a></p>
<p style="color:#4A473C;font-size:14px">If you didn't ask for this, you can ignore this email.</p>
<p style="color:#4A473C;font-size:14px">WeddingOS</p>
</div>`;
  return { subject, text, html };
}

export function memberInviteEmail({
  inviteeName,
  inviterName,
  couple,
  link,
  expiresOn,
}: {
  inviteeName: string;
  inviterName: string;
  couple: string;
  link: string;
  expiresOn: string;
}) {
  const subject = `${inviterName} invited you to help plan ${couple}'s wedding`;
  const text = `Hi ${inviteeName},\n\n${inviterName} invited you to join ${couple}'s wedding on WeddingOS as a member. Open this link to join; it works until ${expiresOn}:\n${link}\n\nSign up or sign in with this email address.\n\nWeddingOS`;
  const html = `<div style="font-family:Inter,Arial,sans-serif;color:#2B2A24;max-width:480px">
<p>Hi ${escape(inviteeName)},</p>
<p>${escape(inviterName)} invited you to join <strong>${escape(couple)}</strong>'s wedding on WeddingOS as a member.</p>
<p><a href="${escape(link)}" style="display:inline-block;background:#4E5B30;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:600">Join the wedding</a></p>
<p style="color:#4A473C;font-size:14px">Sign up or sign in with this email address. The link works until ${escape(expiresOn)}.</p>
<p style="color:#4A473C;font-size:14px">WeddingOS</p>
</div>`;
  return { subject, text, html };
}

export function taskAssignedEmail({
  assigneeName,
  actorName,
  couple,
  title,
  due,
  link,
}: {
  assigneeName: string;
  actorName: string;
  couple: string;
  title: string;
  /** "20 February", or null without a deadline. */
  due: string | null;
  link: string;
}) {
  // A title can hold line breaks (the API allows them); a subject can't.
  const subject = `${actorName} assigned you a task: ${title.replace(/\s+/g, " ").slice(0, 120)}`;
  const dueLine = due ? `It's due on ${due}.` : "It has no deadline yet.";
  const text = `Hi ${assigneeName},\n\n${actorName} assigned you a task for ${couple}'s wedding:\n\n${title}\n\n${dueLine} Open it here:\n${link}\n\nWeddingOS`;
  const html = `<div style="font-family:Inter,Arial,sans-serif;color:#2B2A24;max-width:480px">
<p>Hi ${escape(assigneeName)},</p>
<p>${escape(actorName)} assigned you a task for <strong>${escape(couple)}</strong>'s wedding:</p>
<p style="font-size:18px;font-weight:600;margin:16px 0">${escape(title)}</p>
<p style="color:#4A473C;font-size:14px">${escape(dueLine)}</p>
<p><a href="${escape(link)}" style="display:inline-block;background:#4E5B30;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:600">Open the task</a></p>
<p style="color:#4A473C;font-size:14px">WeddingOS</p>
</div>`;
  return { subject, text, html };
}

/** PRD 9.3: sent after every RSVP submission or change, with what the family told us. */
export function rsvpConfirmationEmail({
  household,
  couple,
  events,
  declined,
  link,
  deadline,
}: {
  household: string;
  couple: string;
  /** Each invited event and who is coming to it. */
  events: { name: string; when: string; people: string[] }[];
  declined: boolean;
  link: string;
  /** "31 January", or null without a deadline. */
  deadline: string | null;
}) {
  const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();
  const subject = declined ? `We'll miss you at ${oneLine(couple)}'s wedding` : `Your RSVP for ${oneLine(couple)}'s wedding`;
  const change = deadline ? `You can change it until ${deadline} with the same link:` : "You can change it any time with the same link:";
  const lines = events.map((e) => `${e.name} (${e.when}): ${e.people.length ? e.people.map(oneLine).join(", ") : "nobody"}`);
  const text = declined
    ? `Dear ${oneLine(household)},\n\nThank you for letting ${couple} know you can't make it. ${change}\n${link}\n\nWeddingOS`
    : `Dear ${oneLine(household)},\n\nThank you for your RSVP. Here's who is coming:\n\n${lines.join("\n")}\n\n${change}\n${link}\n\nWeddingOS`;
  const rows = events
    .map(
      (e) =>
        `<tr><td style="padding:10px 0;border-top:1px solid #E2D8C6;vertical-align:top"><strong>${escape(e.name)}</strong><br><span style="color:#4A473C;font-size:14px">${escape(e.when)}</span></td><td style="padding:10px 0 10px 16px;border-top:1px solid #E2D8C6;vertical-align:top;font-size:14px">${e.people.length ? e.people.map((p) => escape(oneLine(p))).join(", ") : '<span style="color:#4A473C">Nobody</span>'}</td></tr>`,
    )
    .join("");
  const html = `<div style="font-family:Inter,Arial,sans-serif;color:#2B2A24;max-width:480px">
<p>Dear ${escape(oneLine(household))},</p>
${declined ? `<p>Thank you for letting ${escape(couple)} know you can't make it.</p>` : `<p>Thank you for your RSVP to <strong>${escape(couple)}</strong>'s wedding. Here's who is coming:</p><table style="width:100%;border-collapse:collapse;margin:12px 0">${rows}</table>`}
<p style="color:#4A473C;font-size:14px">${escape(change)}</p>
<p><a href="${escape(link)}" style="display:inline-block;background:#4E5B30;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:600">View or change your RSVP</a></p>
<p style="color:#4A473C;font-size:14px">This link is just for your family. WeddingOS</p>
</div>`;
  return { subject, text, html };
}
