import Link from "next/link";
import type { ReactNode } from "react";
import type { NavLink } from "../shared/types";

/**
 * The overview until every section is built: wedding, countdown, a way into Members, and the
 * cards that exist so far (`children`, e.g. "Upcoming events").
 */
export function OverviewPlaceholder({
  title,
  meta,
  countdown,
  body,
  link,
  children,
}: {
  title: string;
  meta: string;
  countdown: string;
  body: string;
  link: NavLink;
  children?: ReactNode;
}) {
  return (
    <>
      <h1 className="m-0 font-serif text-[clamp(2.25rem,5vw,2.75rem)] font-medium leading-[1.1]">{title}</h1>
      <p className="m-0 mt-1 text-muted">{meta}</p>
      <div className="mt-6 flex flex-wrap items-start gap-4">
        <section className="min-w-0 flex-[1_1_300px] rounded-[22px] border border-[#E6DCCB] bg-cream p-6 lg:max-w-[420px]">
          <p className="m-0 font-serif text-[32px] font-semibold leading-[1.1]">{countdown}</p>
          <p className="m-0 mt-2 text-[15px] text-muted">{body}</p>
          <Link href={link.href} className="mt-4 inline-block font-semibold">
            {link.label}
          </Link>
        </section>
        {children && <div className="grid min-w-0 flex-[2_1_300px] items-start gap-4 xl:grid-cols-2">{children}</div>}
      </div>
    </>
  );
}
