/** Small presentation building blocks shared by the homepage sections. */
import Link from "next/link";
import type { ReactNode } from "react";
import type { EmphasisTitle, NavLink } from "./types";

export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-[1200px] px-4 py-20 sm:px-6 sm:py-[104px] ${className}`}>{children}</div>;
}

export function TitleText({ title, emphasisClassName = "" }: { title: EmphasisTitle; emphasisClassName?: string }) {
  return (
    <>
      {title.start}
      {title.emphasis && (
        <>
          {" "}
          <em className={emphasisClassName}>{title.emphasis}</em>
        </>
      )}
      {title.end && <> {title.end}</>}
    </>
  );
}

export function SectionHeading({
  title,
  emphasisClassName,
  className = "",
}: {
  title: EmphasisTitle;
  emphasisClassName?: string;
  className?: string;
}) {
  return (
    <h2 className={`m-0 font-serif text-[clamp(2.4rem,6vw,3.375rem)] font-medium leading-[1.05] ${className}`}>
      <TitleText title={title} emphasisClassName={emphasisClassName} />
    </h2>
  );
}

const pillVariants = {
  primary: "bg-olive font-medium text-white hover:bg-olive-deep",
  secondary: "border border-line bg-cream text-ink hover:border-olive",
  light: "bg-cream font-semibold text-olive-deep hover:bg-white",
  outlineOnDark: "border border-sage bg-olive text-cream hover:bg-olive-deep",
} as const;

const pillSizes = {
  md: "px-[22px] py-3",
  lg: "px-7 py-[17px] text-base sm:px-8",
} as const;

/** Rounded link button. In-page anchors render as <a>, routes as next/link. */
export function PillLink({
  link,
  variant,
  size = "lg",
}: {
  link: NavLink;
  variant: keyof typeof pillVariants;
  size?: keyof typeof pillSizes;
}) {
  const className = `inline-block rounded-full no-underline transition-colors ${pillSizes[size]} ${pillVariants[variant]}`;
  return link.href.startsWith("#") ? (
    <a href={link.href} className={className}>
      {link.label}
    </a>
  ) : (
    <Link href={link.href} className={className}>
      {link.label}
    </Link>
  );
}

/** Plain text link; anchors stay <a>, routes use next/link. */
export function TextLink({ link, className }: { link: NavLink; className: string }) {
  return link.href.startsWith("#") ? (
    <a href={link.href} className={className}>
      {link.label}
    </a>
  ) : (
    <Link href={link.href} className={className}>
      {link.label}
    </Link>
  );
}
