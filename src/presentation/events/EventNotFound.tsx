import Link from "next/link";
import type { NavLink } from "../shared/types";

/** Shown for a deleted event or an event id from another wedding. */
export function EventNotFound({ title, body, link }: { title: string; body: string; link: NavLink }) {
  return (
    <>
      <h1 className="m-0 font-serif text-[clamp(2.25rem,5vw,2.75rem)] font-medium leading-[1.1]">{title}</h1>
      <p className="m-0 mt-1 text-muted">{body}</p>
      <Link href={link.href} className="mt-5 inline-block font-semibold">
        {link.label}
      </Link>
    </>
  );
}
