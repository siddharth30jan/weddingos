import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="bg-olive-deep text-on-deep">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-4 py-9 text-sm sm:px-6">
        <span className="font-serif text-2xl font-semibold text-cream">WeddingOS</span>
        <div className="flex flex-wrap gap-7">
          <a href="#features" className="text-on-deep no-underline hover:text-cream">Features</a>
          <a href="#guests" className="text-on-deep no-underline hover:text-cream">Guests</a>
          <Link href="/signin" className="text-on-deep no-underline hover:text-cream">Sign in</Link>
        </div>
      </div>
    </footer>
  );
}
