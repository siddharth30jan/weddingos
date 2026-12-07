import Link from "next/link";
import type { NavLink } from "../shared/types";

/** The overview until the full dashboard is built: wedding, countdown and a way into Members. */
export function OverviewPlaceholder({
  title,
  meta,
  countdown,
  body,
  link,
}: {
  title: string;
  meta: string;
  countdown: string;
  body: string;
  link: NavLink;
}) {
  return (
    <>
      <h1 className="m-0 font-serif text-[clamp(2.25rem,5vw,2.75rem)] font-medium leading-[1.1]">{title}</h1>
      <p className="m-0 mt-1 text-muted">{meta}</p>
      <section className="mt-6 max-w-[640px] rounded-[22px] border border-[#E6DCCB] bg-cream p-6">
        <p className="m-0 font-serif text-[32px] font-semibold leading-[1.1]">{countdown}</p>
        <p className="m-0 mt-2 text-[15px] text-muted">{body}</p>
        <Link href={link.href} className="mt-4 inline-block font-semibold">
          {link.label}
        </Link>
      </section>
    </>
  );
}
