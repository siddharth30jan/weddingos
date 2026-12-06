import "server-only";
import { EmailMessage } from "../models/EmailMessage";

interface SendInput {
  type: "password_reset";
  to: string;
  subject: string;
  html: string;
  text: string;
  userId?: import("mongoose").Types.ObjectId;
  idempotencyKey?: string;
}

/**
 * Sends through Resend when RESEND_API_KEY is set (ERD 6). Without a key (local
 * development) the email is printed to the server console instead, so flows can be
 * tested end to end. Every attempt is recorded in emailMessages.
 */
export async function sendEmail(input: SendInput): Promise<void> {
  const record = await EmailMessage.create({
    type: input.type,
    to: input.to,
    subject: input.subject,
    userId: input.userId,
    status: "queued",
    statusHistory: [{ status: "queued", at: new Date() }],
  });

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.info(`[email] RESEND_API_KEY not set; not sending. To: ${input.to}\n${input.text}`);
    await EmailMessage.updateOne({ _id: record._id }, { $set: { status: "failed", error: "RESEND_API_KEY not set" } });
    return;
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        ...(input.idempotencyKey ? { "Idempotency-Key": input.idempotencyKey } : {}),
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || "WeddingOS <onboarding@resend.dev>",
        to: [input.to],
        subject: input.subject,
        html: input.html,
        text: input.text,
      }),
    });
    const body = (await response.json().catch(() => null)) as { id?: string; message?: string } | null;
    if (!response.ok) throw new Error(body?.message ?? `Resend responded ${response.status}`);
    const now = new Date();
    await EmailMessage.updateOne(
      { _id: record._id },
      { $set: { status: "sent", resendId: body?.id, sentAt: now }, $push: { statusHistory: { status: "sent", at: now } } },
    );
  } catch (err) {
    console.error("[email] send failed", err);
    await EmailMessage.updateOne(
      { _id: record._id },
      { $set: { status: "failed", error: err instanceof Error ? err.message : String(err) } },
    );
  }
}
