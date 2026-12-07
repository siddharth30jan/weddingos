import type { ReactNode } from "react";

export type NavIconName =
  | "overview"
  | "events"
  | "tasks"
  | "guests"
  | "budget"
  | "vendors"
  | "gallery"
  | "live"
  | "members"
  | "settings";

export interface NavItem {
  key: NavIconName;
  label: string;
  /** Missing while the section is not built yet; the item is then shown greyed with `soonLabel`. */
  href?: string;
  current: boolean;
}

export interface DashboardShellProps {
  brand: string;
  homeHref: string;
  wedding: { title: string; dates: string };
  /** "Switch wedding" control for people in more than one, rendered by a container. */
  switcher?: ReactNode;
  nav: NavItem[];
  soonLabel: string;
  you: { name: string; roleLabel: string; initial: string };
  /** Sign-out control, rendered by a container. */
  signOut: ReactNode;
  children: ReactNode;
}
