import Link from "next/link";
import { LogoMark } from "./Logo";

const sectionLinks = [
  { href: "#features", label: "Features" },
  { href: "#together", label: "Collaboration" },
  { href: "#guests", label: "Guests" },
  { href: "#gallery", label: "Gallery" },
];

export function SiteHeader() {
  return (
    <header className="bg-page">
      <nav
        aria-label="Main"
        className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-5 px-4 py-6 sm:px-6"
      >
        <Link href="/" className="flex items-center gap-2.5 text-ink no-underline">
          <LogoMark />
          <span className="font-serif text-[28px] font-semibold">WeddingOS</span>
        </Link>

        <div className="flex flex-wrap items-center gap-5 text-[15px] md:gap-[30px]">
          {sectionLinks.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="hidden text-muted no-underline transition-colors hover:text-olive-deep md:inline"
            >
              {l.label}
            </a>
          ))}
          <Link
            href="/signin"
            className="font-medium text-ink no-underline hover:text-olive-deep"
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className="rounded-full bg-olive px-[22px] py-3 font-medium text-white no-underline transition-colors hover:bg-olive-deep"
          >
            Get started
          </Link>
        </div>
      </nav>
    </header>
  );
}
