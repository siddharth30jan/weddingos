import "server-only";
import { z } from "zod";
import {
  EVENT_ADDRESS_MAX,
  EVENT_DESCRIPTION_MAX,
  EVENT_NAME_MAX,
  EVENT_PLACE_MAX,
  SCHEDULE_MAX,
  SCHEDULE_TITLE_MAX,
  isRealTime,
} from "@/lib/eventRules";
import { isRealDay } from "@/lib/weddingRules";

const name = z
  .string({ error: "Enter the event's name" })
  .trim()
  .min(1, "Enter the event's name")
  .max(EVENT_NAME_MAX, `Use ${EVENT_NAME_MAX} characters or fewer`);

const description = z
  .string({ error: "Enter a description" })
  .trim()
  .max(EVENT_DESCRIPTION_MAX, `Use ${EVENT_DESCRIPTION_MAX} characters or fewer`);

const date = z
  .string({ error: "Enter the date" })
  .trim()
  .min(1, "Enter the date")
  .refine(isRealDay, "Enter a real date");

const time = (missing: string) =>
  z
    .string({ error: missing })
    .trim()
    .min(1, missing)
    .refine(isRealTime, "Enter a time like 19:00");

const venue = z
  .object({
    name: z.string().trim().max(EVENT_PLACE_MAX, `Use ${EVENT_PLACE_MAX} characters or fewer`).default(""),
    address: z.string().trim().max(EVENT_ADDRESS_MAX, `Use ${EVENT_ADDRESS_MAX} characters or fewer`).default(""),
  })
  .strict();

const scheduleRow = z
  .object({
    time: time("Enter a time for every row"),
    title: z
      .string({ error: "Describe what happens" })
      .trim()
      .min(1, "Describe what happens at every time")
      .max(SCHEDULE_TITLE_MAX, `Keep each row to ${SCHEDULE_TITLE_MAX} characters`),
  })
  .strict();

/** For edits: only the keys sent are changed, so `{ name }` alone keeps the address. */
const venuePatch = z
  .object({
    name: z.string().trim().max(EVENT_PLACE_MAX, `Use ${EVENT_PLACE_MAX} characters or fewer`).optional(),
    address: z.string().trim().max(EVENT_ADDRESS_MAX, `Use ${EVENT_ADDRESS_MAX} characters or fewer`).optional(),
  })
  .strict();

/** POST /weddings/{id}/events. */
export const createEventSchema = z
  .object({
    name,
    description: description.default(""),
    date,
    startTime: time("Enter the start time"),
    endTime: time("Enter the end time"),
    venue: venue.default({ name: "", address: "" }),
  })
  .strict()
  .refine((v) => v.startTime !== v.endTime, { path: ["endTime"], message: "End time must be different from the start" });

/**
 * PATCH /weddings/{id}/events/{eventId}. Any field may be sent; `version` (the `version` from the
 * last read) is required so a stale save is refused instead of overwriting someone else's change.
 */
export const updateEventSchema = z
  .object({
    version: z.string({ error: "Reload the event and try again" }).min(1, "Reload the event and try again"),
    name: name.optional(),
    description: description.optional(),
    date: date.optional(),
    startTime: time("Enter the start time").optional(),
    endTime: time("Enter the end time").optional(),
    venue: venuePatch.optional(),
    schedule: z.array(scheduleRow).max(SCHEDULE_MAX, `Keep the schedule to ${SCHEDULE_MAX} rows`).optional(),
  })
  .strict();

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
