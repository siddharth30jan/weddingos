/** Temporary landing page after sign-in until the dashboard feature is built. Server-only: reads the session. */
import { redirect } from "next/navigation";
import { routes } from "@/lib/routes";
import { getCurrentUser } from "@/server/auth/session";
import { ComingSoon } from "@/presentation/shared/ComingSoon";
import { SignOutContainer } from "../auth/SignOutContainer";

export async function DashboardPlaceholderContainer() {
  const user = await getCurrentUser();
  if (!user) redirect(routes.signIn);

  const firstName = user.name.split(" ")[0];
  return (
    <ComingSoon
      title={`You're in, ${firstName}`}
      body={`Signed in as ${user.email}. The dashboard is the next feature being built.`}
      link={{ href: routes.home, label: "Back to the homepage" }}
      action={<SignOutContainer />}
    />
  );
}
