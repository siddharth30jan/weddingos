import Link from "next/link";
import type { FooterProps } from "./types";

export function SiteFooter({ brand, links }: FooterProps) {
  return (
    <footer className="bg-olive-deep text-on-deep">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-4 py-9 text-sm sm:px-6">
        <span className="font-serif text-2xl font-semibold text-cream">{brand}</span>
        <div className="flex flex-wrap gap-7">
          {links.map((l) =>
            l.href.startsWith("#") ? (
              <a key={l.href} href={l.href} className="text-on-deep no-underline hover:text-cream">
                {l.label}
              </a>
            ) : (
              <Link key={l.href} href={l.href} className="text-on-deep no-underline hover:text-cream">
                {l.label}
              </Link>
            ),
          )}
        </div>
      </div>
    </footer>
  );
}
