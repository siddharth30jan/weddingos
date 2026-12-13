import "server-only";
import { EmailMessage } from "../models/EmailMessage";

interface SendInput {
  type: "password_reset" | "member_invite" | "task_assigned" | "rsvp_confirmation" | "invitation";
  to: string;
  subject: string;
  html: string;
  text: string;
  userId?: import("mongoose").Types.ObjectId;
  weddingId?: import("mongoose").Types.ObjectId;
  taskId?: import("mongoose").Types.ObjectId;
  householdId?: import("mongoose").Types.ObjectId;
  idempotencyKey?: string;
}

/**
 * Sends through Resend when RESEND_API_KEY is set (ERD 6). Without a key (local
 * development) the email is printed to the server console instead, so flows can be
 * tested end to end. Every attempt is recorded in emailMessages. Returns whether the email went
 * out (printing in development counts), so callers can tell the user when it did not.
 */
export async function sendEmail(input: SendInput): Promise<{ sent: boolean }> {
  const record = await EmailMessage.create({
    type: input.type,
    to: input.to,
    subject: input.subject,
    userId: input.userId,
    weddingId: input.weddingId,
    taskId: input.taskId,
    householdId: input.householdId,
    status: "queued",
    statusHistory: [{ status: "queued", at: new Date() }],
  });

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    // Only local development may print an email (it can contain a reset or join link). Anywhere
    // else, a missing key is an error and nothing sensitive is logged (ERD 11.5).
    if (process.env.NODE_ENV === "development") {
      console.info(`[email] RESEND_API_KEY not set; printing instead of sending. To: ${input.to}\n${input.text}`);
    } else {
      console.error("[email] RESEND_API_KEY is not set; email not sent", { type: input.type });
    }
    const now = new Date();
    await EmailMessage.updateOne(
      { _id: record._id },
      { $set: { status: "failed", error: "RESEND_API_KEY not set" }, $push: { statusHistory: { status: "failed", at: now } } },
    );
    return { sent: process.env.NODE_ENV === "development" };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      // Never hold a request open on a slow email service.
      signal: AbortSignal.timeout(10_000),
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
    return { sent: true };
  } catch (err) {
    console.error("[email] send failed", err);
    await EmailMessage.updateOne(
      { _id: record._id },
      { $set: { status: "failed", error: err instanceof Error ? err.message : String(err) } },
    );
    return { sent: false };
  }
}
