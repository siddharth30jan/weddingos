/**
 * Server side of every dashboard page: signed in, has a wedding, and the frame (sidebar) around
 * the page. Sections the user's role can't see (Budget for members) are left out of the menu.
 */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { can, ROLE_LABEL } from "@/lib/permissions";
import { routes } from "@/lib/routes";
import { getCurrentUser, type PublicUser } from "@/server/auth/session";
import type { PublicWedding } from "@/server/weddings/present";
import { weddingsForUser } from "@/server/weddings/queries";
import { ACTIVE_WEDDING_COOKIE } from "@/server/weddings/active";
import { DashboardShell } from "@/presentation/dashboard/DashboardShell";
import type { NavIconName, NavItem } from "@/presentation/dashboard/types";
import { SignOutContainer } from "../auth/SignOutContainer";
import { formatDateRange } from "../onboarding/format";
import { WeddingSwitcherContainer } from "./WeddingSwitcherContainer";

export interface DashboardContext {
  user: PublicUser;
  wedding: PublicWedding;
  /** Every wedding the user is in, for the switcher. */
  weddings: PublicWedding[];
}

/**
 * Redirects to sign in or onboarding when the dashboard can't be shown yet. Shows the wedding
 * chosen last (cookie set on create, join and switch) while the user is still in it.
 */
export async function loadDashboard(): Promise<DashboardContext> {
  const user = await getCurrentUser();
  if (!user) redirect(routes.signIn);
  const weddings = await weddingsForUser(user.id);
  const activeId = (await cookies()).get(ACTIVE_WEDDING_COOKIE)?.value;
  const wedding = weddings.find((w) => w.id === activeId) ?? weddings[0];
  if (!wedding) redirect(routes.onboarding);
  return { user, wedding, weddings };
}

/** Built sections link to their page; the rest show "Soon" until their feature ships. */
const SECTIONS: { key: NavIconName; label: string; href?: string }[] = [
  { key: "overview", label: "Overview", href: routes.dashboard },
  { key: "events", label: "Events", href: routes.events },
  { key: "tasks", label: "Tasks", href: routes.tasks },
  { key: "guests", label: "Guests & invitations", href: routes.guests },
  { key: "budget", label: "Budget", href: routes.budget },
  { key: "vendors", label: "Vendors" },
  { key: "gallery", label: "Gallery" },
  { key: "live", label: "Live streaming" },
  { key: "members", label: "Members", href: routes.members },
  { key: "settings", label: "Settings" },
];

export function navFor(role: PublicWedding["role"], active: NavIconName): NavItem[] {
  return SECTIONS.filter((s) => s.key === "settings" || can(role, s.key, "view")).map((s) => ({
    key: s.key,
    label: s.label,
    href: s.href,
    current: s.key === active,
  }));
}

const coupleTitle = (w: PublicWedding) =>
  [w.partners.bride, w.partners.groom].map((n) => n.split(/\s+/)[0]).filter(Boolean).join(" & ");

export function DashboardFrameContainer({
  context: { user, wedding, weddings },
  active,
  children,
}: {
  context: DashboardContext;
  active: NavIconName;
  children: ReactNode;
}) {
  const roleLabel =
    wedding.role === "owner" && wedding.you
      ? `${ROLE_LABEL.owner} · ${wedding.you}`
      : ROLE_LABEL[wedding.role];
  return (
    <DashboardShell
      brand="WeddingOS"
      homeHref={routes.home}
      wedding={{ title: coupleTitle(wedding), dates: formatDateRange(wedding.startDate, wedding.endDate) }}
      switcher={
        weddings.length > 1 ? (
          <WeddingSwitcherContainer
            others={weddings.filter((w) => w.id !== wedding.id).map((w) => ({ id: w.id, title: coupleTitle(w) }))}
          />
        ) : undefined
      }
      nav={navFor(wedding.role, active)}
      soonLabel="Soon"
      you={{ name: user.name, roleLabel, initial: (user.name.trim()[0] ?? "?").toUpperCase() }}
      signOut={<SignOutContainer variant="onDark" />}
    >
      {children}
    </DashboardShell>
  );
}
