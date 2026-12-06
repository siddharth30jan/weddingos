/** Server side of /onboarding: must be signed in, and only for people without a wedding yet. */
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { routes } from "@/lib/routes";
import { getCurrentUser } from "@/server/auth/session";
import { todayIn } from "@/server/weddings/dates";
import { MAX_YEARS_AHEAD, WEDDING_TIMEZONE, addYears } from "@/lib/weddingRules";
import { weddingsForUser } from "@/server/weddings/queries";
import { OnboardingContainer } from "./OnboardingContainer";

export async function OnboardingGateContainer() {
  await connection(); // per request: uses the session and today's date
  const user = await getCurrentUser();
  if (!user) redirect(routes.signIn);
  const weddings = await weddingsForUser(user.id);
  if (weddings.length) redirect(routes.dashboard);
  const today = todayIn(WEDDING_TIMEZONE);
  return <OnboardingContainer email={user.email} today={today} latestStart={addYears(today, MAX_YEARS_AHEAD)} />;
}
