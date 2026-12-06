/** Instant checks before calling the API. The API applies the same rules again (src/lib/weddingRules.ts). */
import {
  CITY_MAX,
  MAX_WEDDING_DAYS,
  MAX_YEARS_AHEAD,
  NAME_MAX,
  STORY_MAX,
  VENUE_MAX,
  addDays,
  isRealDay,
} from "@/lib/weddingRules";
import { copy } from "./onboardingContent";

const v = copy.validation;

export type OnboardingField = "brideName" | "groomName" | "story" | "startDate" | "endDate" | "city" | "venueName";
export const FIELD_ORDER: OnboardingField[] = ["brideName", "groomName", "story", "startDate", "endDate", "city", "venueName"];

export type OnboardingValues = Record<OnboardingField, string>;

/**
 * `today` and `latestStart` (YYYY-MM-DD, wedding time zone) come from the server.
 * Date inputs give YYYY-MM-DD, so plain string comparison orders them correctly.
 */
export function validate(values: OnboardingValues, today: string, latestStart: string): Partial<Record<OnboardingField, string>> {
  const e: Partial<Record<OnboardingField, string>> = {};
  const bride = values.brideName.trim();
  const groom = values.groomName.trim();
  if (!bride) e.brideName = v.brideRequired;
  else if (bride.length > NAME_MAX) e.brideName = v.nameTooLong;
  if (!groom) e.groomName = v.groomRequired;
  else if (groom.length > NAME_MAX) e.groomName = v.nameTooLong;

  const story = values.story.trim();
  if (story.length > STORY_MAX) e.story = v.storyTooLong(story.length);

  const start = values.startDate;
  if (!start || !isRealDay(start)) e.startDate = v.startRequired;
  else if (start < today) e.startDate = v.startInPast;
  else if (start > latestStart) e.startDate = v.startTooFar(MAX_YEARS_AHEAD);

  const end = values.endDate;
  if (!end || !isRealDay(end)) e.endDate = v.endRequired;
  else if (start && end < start) e.endDate = v.endBeforeStart;
  else if (start && isRealDay(start) && end > addDays(start, MAX_WEDDING_DAYS - 1)) e.endDate = v.endTooLong(MAX_WEDDING_DAYS);

  const city = values.city.trim();
  if (!city) e.city = v.cityRequired;
  else if (city.length > CITY_MAX) e.city = v.cityTooLong;
  if (values.venueName.trim().length > VENUE_MAX) e.venueName = v.venueTooLong;
  return e;
}
