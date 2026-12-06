import Link from "next/link";
import type { ReactNode } from "react";
import type { NavLink } from "./types";

/** Temporary page for routes whose feature is not built yet. */
export function ComingSoon({
  title,
  body,
  link,
  action,
}: {
  title: string;
  body: string;
  link: NavLink;
  action?: ReactNode;
}) {
  return (
    <main id="main" className="flex min-h-screen items-center justify-center bg-page px-6">
      <div className="max-w-[460px] text-center">
        <h1 className="m-0 font-serif text-[44px] font-medium leading-tight">{title}</h1>
        <p className="mt-3 text-muted">{body}</p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-5">
          {action}
          <Link href={link.href} className="font-semibold">
            {link.label}
          </Link>
        </div>
      </div>
    </main>
  );
}
