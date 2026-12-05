"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { RichTextView } from "../shared/RichTextView";
import { primaryButton, secondaryButton } from "./buttons";
import { CheckIcon, ClockIcon, MailIcon } from "./icons";
import type { StatusViewProps } from "./types";

const iconFor = { mail: MailIcon, clock: ClockIcon, check: CheckIcon } as const;
const toneFor = {
  success: "bg-sage-tint text-olive",
  warning: "bg-alert-warn-bg text-alert-warn-icon",
} as const;

/** Confirmation and dead-end screens: email sent, link expired, password updated. */
export function StatusView({ icon, tone, title, paragraphs, action, footnote, focusHeading }: StatusViewProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const IconComponent = iconFor[icon];

  // Move focus to the new heading so screen readers announce the change of screen.
  useEffect(() => {
    if (focusHeading) heading.current?.focus();
  }, [focusHeading]);

  return (
    <div>
      <div aria-hidden="true" className={`flex h-[72px] w-[72px] items-center justify-center rounded-full ${toneFor[tone]}`}>
        <IconComponent />
      </div>
      <h1
        ref={heading}
        tabIndex={-1}
        className="mb-0 mt-7 font-serif text-[clamp(2.4rem,7vw,3rem)] font-medium leading-[1.05] outline-none"
      >
        {title}
      </h1>
      {paragraphs.map((p, i) => (
        <p key={i} className="mb-0 mt-3 text-base text-muted">
          <RichTextView parts={p} />
        </p>
      ))}
      <div className="mt-8">
        <Link href={action.link.href} className={action.variant === "primary" ? primaryButton : secondaryButton}>
          {action.link.label}
        </Link>
      </div>
      {footnote && (
        <p className={`mb-0 mt-6 ${footnote.centered ? "text-center text-[15px] text-muted" : "text-sm text-hint"}`}>
          <RichTextView parts={footnote.text} linkClassName="font-semibold text-olive hover:text-olive-deep" />
        </p>
      )}
    </div>
  );
}
