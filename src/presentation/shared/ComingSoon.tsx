import Link from "next/link";
import type { NavLink } from "./types";

/** Temporary page for routes whose feature is not built yet. */
export function ComingSoon({ title, body, link }: { title: string; body: string; link: NavLink }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-page px-6">
      <div className="max-w-[460px] text-center">
        <h1 className="m-0 font-serif text-[44px] font-medium leading-tight">{title}</h1>
        <p className="mt-3 text-muted">{body}</p>
        <Link href={link.href} className="mt-6 inline-block font-semibold">
          {link.label}
        </Link>
      </div>
    </main>
  );
}
