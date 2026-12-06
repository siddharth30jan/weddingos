"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { primaryButton } from "../auth/buttons";
import { CheckIcon } from "../auth/icons";
import { RichTextView } from "../shared/RichTextView";
import type { OnboardingDoneViewProps } from "./types";

const stepTone = {
  olive: "bg-olive text-white",
  terracotta: "bg-terracotta text-ink",
  sage: "bg-sage text-ink",
} as const;

/** "Congratulations" screen shown right after the wedding is created. */
export function OnboardingDoneView({ greeting, summary, steps, primary, footnote }: OnboardingDoneViewProps) {
  const heading = useRef<HTMLHeadingElement>(null);

  // The screen replaces the form, so move focus to its heading for screen readers.
  useEffect(() => {
    heading.current?.focus();
  }, []);

  return (
    <div>
      <div aria-hidden="true" className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-sage-tint text-olive">
        <CheckIcon />
      </div>
      <h1
        ref={heading}
        tabIndex={-1}
        className="mb-0 mt-7 font-serif text-[clamp(2.6rem,7vw,3.25rem)] font-medium leading-[1.05] outline-none"
      >
        {greeting.start} <em className="text-olive">{greeting.name}</em>
        {greeting.end}
      </h1>
      <p className="mb-0 mt-3 text-[17px] text-muted">
        <RichTextView parts={summary} />
      </p>

      <ol className="m-0 mt-7 flex list-none flex-col gap-3 p-0">
        {steps.map((s, i) => (
          <li key={s.title}>
            <Link
              href={s.link.href}
              className="flex items-start gap-3.5 rounded-2xl border border-line bg-paper px-[18px] py-4 text-ink no-underline transition-colors hover:border-olive hover:text-ink"
            >
              <span
                aria-hidden="true"
                className={`flex h-8 w-8 flex-none items-center justify-center rounded-full font-serif text-lg font-semibold ${stepTone[s.tone]}`}
              >
                {i + 1}
              </span>
              <span>
                <strong className="font-semibold">{s.title}</strong>
                <span className="mt-0.5 block text-[13px] text-muted">{s.text}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>

      <Link href={primary.href} className={`${primaryButton} mt-8`}>
        {primary.label}
      </Link>
      <p className="mb-0 mt-4 text-center text-sm text-hint">
        <RichTextView parts={footnote} linkClassName="font-medium" />
      </p>
    </div>
  );
}
