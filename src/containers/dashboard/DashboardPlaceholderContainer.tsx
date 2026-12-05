/** Temporary landing page after sign-in until the dashboard feature is built. */
import { routes } from "@/lib/routes";
import { ComingSoon } from "@/presentation/shared/ComingSoon";

export function DashboardPlaceholderContainer() {
  return (
    <ComingSoon
      title="You're in"
      body="The dashboard is the next feature being built. For now, this is where sign-in and sign-up land."
      link={{ href: routes.home, label: "Back to the homepage" }}
    />
  );
}
