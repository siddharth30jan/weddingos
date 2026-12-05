import { TextLink } from "./primitives";
import type { FooterProps } from "./types";

export function SiteFooter({ brand, navLabel, links }: FooterProps) {
  return (
    <footer data-surface="dark" className="bg-olive-deep text-on-deep">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-4 py-9 text-sm sm:px-6">
        <span className="font-serif text-2xl font-semibold text-cream">{brand}</span>
        <nav aria-label={navLabel}>
          <ul className="m-0 flex list-none flex-wrap gap-7 p-0">
            {links.map((l) => (
              <li key={l.href}>
                <TextLink link={l} className="text-on-deep no-underline hover:text-cream" />
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
