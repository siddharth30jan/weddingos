import Link from "next/link";
import { LogoMark } from "./LogoMark";
import { PillLink, TextLink } from "./primitives";
import type { HeaderProps } from "./types";

export function SiteHeader({ brand, sectionLinks, signIn, signUp, skipLinkLabel }: HeaderProps) {
  return (
    <header className="bg-page">
      <a
        href="#main"
        className="sr-only rounded-full bg-olive px-4 py-2 text-white focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50"
      >
        {skipLinkLabel}
      </a>
      <nav aria-label="Main" className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <Link href="/" className="flex items-center gap-2.5 text-ink no-underline">
            <LogoMark />
            <span className="font-serif text-[28px] font-semibold">{brand}</span>
          </Link>

          <div className="flex flex-wrap items-center gap-5 text-[15px] md:gap-[30px]">
            {sectionLinks.map((l) => (
              <TextLink
                key={l.href}
                link={l}
                className="hidden text-muted no-underline transition-colors hover:text-olive-deep md:inline"
              />
            ))}
            <TextLink link={signIn} className="font-medium text-ink no-underline hover:text-olive-deep" />
            <PillLink link={signUp} variant="primary" size="md" />
          </div>
        </div>

        {/* Phones: section links on their own wrapping row instead of a menu. */}
        <ul className="m-0 mt-4 flex list-none flex-wrap gap-x-5 gap-y-1 p-0 text-sm md:hidden">
          {sectionLinks.map((l) => (
            <li key={l.href}>
              <TextLink link={l} className="text-muted no-underline hover:text-olive-deep" />
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
