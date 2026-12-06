import Link from "next/link";
import type { ReactNode } from "react";
import { TitleText } from "../shared/TitleText";
import type { AuthShellProps, AuthShellSlots } from "./types";

/** Two-panel layout for every auth screen: olive brand panel, then the form. */
export function AuthShell({
  brand,
  homeHref,
  aside,
  asideBody,
  asideFooter,
  wide = false,
  children,
}: AuthShellProps & AuthShellSlots & { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-wrap bg-page text-ink">
      <aside
        data-surface="dark"
        className="relative isolate flex min-h-[220px] flex-[1_1_420px] flex-col justify-between gap-10 overflow-hidden bg-olive p-8 text-cream sm:min-h-[320px] sm:p-12"
      >
        <div
          aria-hidden="true"
          className="absolute -right-[70px] top-[90px] -z-10 h-[420px] w-[300px] rounded-[150px_150px_0_0] border-[1.5px] border-sage"
        />
        <div aria-hidden="true" className="absolute right-[60px] top-[60px] -z-10 h-24 w-24 rounded-full bg-terracotta" />
        <div
          aria-hidden="true"
          className="absolute -bottom-[60px] -left-[60px] -z-10 h-[220px] w-[220px] rounded-full bg-blush opacity-55"
        />
        <Link href={homeHref} className="w-fit font-serif text-[28px] font-semibold text-cream no-underline hover:text-white">
          {brand}
        </Link>
        <div>
          {asideBody ?? (
            <>
              <p className="m-0 max-w-[400px] font-serif text-[clamp(2rem,5vw,2.75rem)] leading-[1.08]">
                <TitleText title={aside.title} />
              </p>
              {aside.subtitle && <p className="mt-4 max-w-[360px] text-[15px] text-on-olive">{aside.subtitle}</p>}
            </>
          )}
          {asideFooter}
        </div>
      </aside>

      <main id="main" className={`flex ${wide ? "flex-[1_1_640px]" : "flex-[1_1_560px]"} items-center justify-center px-6 py-14`}>
        <div className={`w-full ${wide ? "max-w-[600px]" : "max-w-[420px]"}`}>{children}</div>
      </main>
    </div>
  );
}
