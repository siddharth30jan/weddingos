import Link from "next/link";
import type { DashboardShellProps, NavIconName } from "./types";

const iconPaths: Record<NavIconName, string> = {
  overview: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  events: "M3 5h18v16H3zM3 10h18M8 3v4M16 3v4",
  tasks: "M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h11",
  guests:
    "M5.5 8a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6",
  budget: "M2.5 6h19v13h-19zM2.5 10h19M7 15h3",
  vendors: "M4 9l1.5-5h13L20 9M4 9h16v11H4zM10 20v-5h4v5",
  gallery: "M3 4h18v16H3zM7 10a2 2 0 1 0 4 0a2 2 0 1 0-4 0M21 16l-5-5-9 9",
  live: "M2.5 5h15v14h-15zM17.5 10l4-2.5v9l-4-2.5",
  members: "M8 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4 21a8 8 0 0 1 16 0",
  settings:
    "M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1",
};

function NavIcon({ name }: { name: NavIconName }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="flex-none"
    >
      <path d={iconPaths[name]} />
    </svg>
  );
}

/**
 * The signed-in frame (design: "Sidebar component"): deep-olive sidebar with the wedding,
 * sections and you; content on the right. On small screens the sidebar becomes a top bar
 * with a horizontally scrolling section list.
 */
export function DashboardShell({ brand, homeHref, wedding, switcher, nav, soonLabel, you, signOut, children }: DashboardShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-page text-ink lg:flex-row">
      <aside
        data-surface="dark"
        className="flex flex-col gap-5 bg-olive-deep px-4 py-5 text-cream lg:sticky lg:top-0 lg:h-screen lg:w-[240px] lg:flex-none lg:gap-7 lg:overflow-y-auto lg:px-[18px] lg:py-7"
      >
        <div className="flex items-center justify-between gap-3 lg:block">
          <Link href={homeHref} className="flex items-center gap-2.5 px-2 text-cream no-underline hover:text-white">
            <svg width="28" height="28" viewBox="0 0 30 30" aria-hidden="true">
              <circle cx="11" cy="15" r="9" fill="#B7C29A" />
              <circle cx="19" cy="15" r="9" fill="#EBC9BE" fillOpacity="0.85" />
            </svg>
            <span className="font-serif text-[26px] font-semibold">{brand}</span>
          </Link>
          <div className="lg:hidden">{signOut}</div>
        </div>

        <div className="rounded-[14px] border border-[#56653A] bg-[#3D4A26] px-3.5 py-3">
          <p className="m-0 text-[15px] font-medium">{wedding.title}</p>
          <p className="m-0 text-xs text-[#C9D0B4]">{wedding.dates}</p>
          {switcher}
        </div>

        <nav aria-label="Workspace" className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:overflow-visible lg:px-0">
          <ul className="m-0 flex list-none gap-1 p-0 lg:flex-col lg:gap-0.5">
            {nav.map((item) => (
              <li key={item.key} className="flex-none">
                {item.href ? (
                  <Link
                    href={item.href}
                    aria-current={item.current ? "page" : undefined}
                    className={`flex items-center gap-3 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-[15px] no-underline ${
                      item.current
                        ? "bg-cream font-semibold text-olive-deep hover:text-olive-deep"
                        : "text-on-deep hover:bg-[#3D4A26] hover:text-white"
                    }`}
                  >
                    <NavIcon name={item.key} />
                    {item.label}
                  </Link>
                ) : (
                  <span
                    aria-disabled="true"
                    className="flex items-center gap-3 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-[15px] text-on-deep/60 lg:whitespace-normal"
                  >
                    <NavIcon name={item.key} />
                    <span className="min-w-0">{item.label}</span>
                    {/* Wraps the label instead of running past the sidebar ("Guests & invitations"). */}
                    <span className="ml-auto flex-none rounded-full bg-[#3D4A26] px-2 py-0.5 text-[11px] font-medium text-on-deep">
                      {soonLabel}
                    </span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-auto hidden items-center gap-3 border-t border-[#45532B] px-2 pt-3 lg:flex">
          <span
            aria-hidden="true"
            className="flex h-[38px] w-[38px] flex-none items-center justify-center rounded-full bg-blush font-semibold text-ink"
          >
            {you.initial}
          </span>
          <span className="min-w-0 text-sm">
            <span className="block truncate">{you.name}</span>
            <span className="block text-xs text-[#C9D0B4]">{you.roleLabel}</span>
          </span>
        </div>
        <div className="hidden px-2 lg:block">{signOut}</div>
      </aside>

      <main id="main" className="min-w-0 flex-1 px-4 pb-14 pt-7 sm:px-9 sm:pt-8">
        {children}
      </main>
    </div>
  );
}
