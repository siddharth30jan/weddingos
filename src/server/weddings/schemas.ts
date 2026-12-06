import "server-only";
import { z } from "zod";
import { CITY_MAX, NAME_MAX, STORY_MAX, VENUE_MAX, isRealDay } from "@/lib/weddingRules";

const day = (message: string) => z.string({ error: message }).refine(isRealDay, message);

const name = (label: string) =>
  z.string({ error: `Enter the ${label}'s name` }).trim().min(1, `Enter the ${label}'s name`).max(NAME_MAX, `Use ${NAME_MAX} characters or fewer`);

/** POST /api/v1/weddings (onboarding). Rules that need "today" are checked in the route. */
export const createWeddingSchema = z
  .object({
    brideName: name("bride"),
    groomName: name("groom"),
    creatorRole: z.enum(["bride", "groom"], { error: "Choose bride or groom" }),
    story: z.string().trim().max(STORY_MAX, `Use ${STORY_MAX} characters or fewer`).optional().default(""),
    startDate: day("Choose the date the wedding starts"),
    endDate: day("Choose the date the wedding ends"),
    city: z.string({ error: "Enter the city" }).trim().min(1, "Enter the city").max(CITY_MAX, `Use ${CITY_MAX} characters or fewer`),
    venueName: z.string().trim().max(VENUE_MAX, `Use ${VENUE_MAX} characters or fewer`).optional().default(""),
  })
  .refine((v) => v.endDate >= v.startDate, {
    path: ["endDate"],
    message: "The end date can't be before the start date",
  });

export type CreateWeddingInput = z.infer<typeof createWeddingSchema>;
