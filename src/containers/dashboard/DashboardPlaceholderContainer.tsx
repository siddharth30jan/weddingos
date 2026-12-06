/** Temporary landing page after sign-in until the dashboard feature is built. Server-only: reads the session. */
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { routes } from "@/lib/routes";
import { getCurrentUser } from "@/server/auth/session";
import { weddingsForUser } from "@/server/weddings/queries";
import { ComingSoon } from "@/presentation/shared/ComingSoon";
import { SignOutContainer } from "../auth/SignOutContainer";
import { countdownText } from "../shared/countdown";

export async function DashboardPlaceholderContainer() {
  await connection(); // per request: uses the session and today's date
  const user = await getCurrentUser();
  if (!user) redirect(routes.signIn);
  const [wedding] = await weddingsForUser(user.id);
  if (!wedding) redirect(routes.onboarding);

  return (
    <ComingSoon
      title={wedding.name}
      body={`${countdownText(wedding.daysToGo)} Signed in as ${user.email}. The full dashboard is the next feature being built.`}
      link={{ href: routes.home, label: "Back to the homepage" }}
      action={<SignOutContainer />}
    />
  );
}
