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
