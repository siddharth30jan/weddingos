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
