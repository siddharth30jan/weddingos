import "server-only";
import { z } from "zod";
import { INVITE_NAME_MAX } from "@/lib/permissions";

/**
 * POST /weddings/{id}/invites. Name and email only: the role is always "member" and is set by
 * the server, so a body that tries to send a role or permissions is rejected (PRD 3.5).
 */
export const inviteSchema = z
  .object({
    name: z
      .string({ error: "Enter their name" })
      .trim()
      .min(1, "Enter their name")
      .max(INVITE_NAME_MAX, `Use ${INVITE_NAME_MAX} characters or fewer`),
    email: z
      .string({ error: "Enter their email address" })
      .trim()
      .toLowerCase()
      .min(1, "Enter their email address")
      .max(254, "Enter a valid email address")
      .pipe(z.email({ error: "Enter a valid email address, like name@example.com" })),
  })
  .strict();

export type InviteInput = z.infer<typeof inviteSchema>;
