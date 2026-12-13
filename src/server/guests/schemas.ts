import "server-only";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import {
  GUEST_NAME_MAX,
  GUEST_NOTES_MAX,
  HOUSEHOLD_NAME_MAX,
  HOUSEHOLD_NOTES_MAX,
  MAX_GUESTS_PER_HOUSEHOLD,
  RSVP_NOTE_MAX,
  RSVP_STATUSES,
  normalisePhone,
} from "@/lib/guestRules";
import { isRealDay } from "@/lib/weddingRules";

const objectId = (message: string) => z.string().refine((v) => isValidObjectId(v), message);
const displayName = z
  .string({ error: "Enter the household's name" })
  .trim()
  .min(1, "Enter the household's name")
  .max(HOUSEHOLD_NAME_MAX, `Use ${HOUSEHOLD_NAME_MAX} characters or fewer`);
const guestName = z
  .string({ error: "Enter a name" })
  .trim()
  .min(1, "Enter a name")
  .max(GUEST_NAME_MAX, `Use ${GUEST_NAME_MAX} characters or fewer`);
const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "Use 254 characters or fewer")
  .refine((v) => v === "" || z.email().safeParse(v).success, "Enter an email like name@example.com");
const phone = z
  .string()
  .max(30, "Enter a phone number like +91 98765 43210")
  .transform((v, ctx) => {
    const n = normalisePhone(v);
    if (n === null) {
      ctx.addIssue({ code: "custom", message: "Enter a phone number like +91 98765 43210" });
      return z.NEVER;
    }
    return n;
  });
const guestNotes = z.string().trim().max(GUEST_NOTES_MAX, `Use ${GUEST_NOTES_MAX} characters or fewer`);
const eventIds = z.array(objectId("Pick events from the list")).max(30, "Pick events from the list");
const version = z.string({ error: "Reload and try again" }).min(1, "Reload and try again");

/** POST /weddings/{id}/households. */
export const createHouseholdSchema = z
  .object({
    displayName,
    primaryGuestName: guestName,
    // Required: the invitation is emailed as soon as the household is added (PRD 8.3).
    email: email.refine((v) => v !== "", "Enter their email so we can send the invitation"),
    phone: phone.default(""),
    invitedEventIds: eventIds.min(1, "Pick at least one event"),
    notes: z.string().trim().max(HOUSEHOLD_NOTES_MAX, `Use ${HOUSEHOLD_NOTES_MAX} characters or fewer`).default(""),
  })
  .strict();

/** PATCH /weddings/{id}/households/{householdId}. */
export const updateHouseholdSchema = z
  .object({
    version,
    displayName: displayName.optional(),
    email: email.refine((v) => v !== "", "Enter their email so we can send the invitation").optional(),
    phone: phone.optional(),
    invitedEventIds: eventIds.min(1, "Pick at least one event").optional(),
    notes: z.string().trim().max(HOUSEHOLD_NOTES_MAX, `Use ${HOUSEHOLD_NOTES_MAX} characters or fewer`).optional(),
  })
  .strict();

const attendanceItem = z.object({ eventId: objectId("Pick events from the list"), status: z.enum(["attending", "not_attending"]) }).strict();

/** POST …/guests (the couple adds someone to a household). */
export const addGuestSchema = z.object({ version, name: guestName, notes: guestNotes.default("") }).strict();

/** PATCH …/guests/{guestId}: rename, notes, or the couple answering for them. */
export const updateGuestSchema = z
  .object({
    version,
    name: guestName.optional(),
    notes: guestNotes.optional(),
    attendance: z.array(attendanceItem).max(30).optional(),
  })
  .strict();

/** Any write that only needs the household's version (delete a guest, reopen, new link). */
export const versionSchema = z.object({ version }).strict();

/** PATCH /weddings/{id}: for now only the RSVP deadline (a day, or null for none). */
export const weddingRsvpSchema = z
  .object({
    rsvpDeadline: z.string().refine(isRealDay, "Enter a real date").nullable(),
  })
  .strict();

/** PUT /public/invitations/{token}/rsvp (API 12.1). */
export const rsvpSchema = z
  .object({
    version,
    declined: z.boolean().default(false),
    note: z.string().trim().max(RSVP_NOTE_MAX, `Use ${RSVP_NOTE_MAX} characters or fewer`).default(""),
    guests: z
      .array(
        z
          .object({
            id: objectId("Reload the page and try again").nullable(),
            name: guestName,
            notes: guestNotes.default(""),
            attending: z.array(objectId("Pick from your invited events")).max(30),
          })
          .strict(),
      )
      .min(1, "Add at least one person")
      .max(MAX_GUESTS_PER_HOUSEHOLD, `Up to ${MAX_GUESTS_PER_HOUSEHOLD} people per family`),
  })
  .strict();

export const listQuerySchema = z.object({
  rsvpStatus: z.enum(RSVP_STATUSES).optional(),
  eventId: objectId("Unknown event").optional(),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});

export type CreateHouseholdInput = z.infer<typeof createHouseholdSchema>;
export type UpdateHouseholdInput = z.infer<typeof updateHouseholdSchema>;
export type AddGuestInput = z.infer<typeof addGuestSchema>;
export type UpdateGuestInput = z.infer<typeof updateGuestSchema>;
export type RsvpInput = z.infer<typeof rsvpSchema>;
export type ListQuery = z.infer<typeof listQuerySchema>;
