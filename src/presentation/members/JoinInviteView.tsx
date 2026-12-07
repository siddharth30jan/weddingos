"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { AuthShell } from "../auth/AuthShell";
import { primaryButton, secondaryButton } from "../auth/buttons";
import { AlertCircleIcon, Spinner } from "../auth/icons";
import type { AuthShellProps } from "../auth/types";
import { SaveTheDate } from "../onboarding/PreviewCard";
import { RichTextView } from "../shared/RichTextView";
import type { NavLink, RichText } from "../shared/types";

export type JoinActions =
  | { kind: "signedOut"; signUp: NavLink; signIn: NavLink }
  | { kind: "signedIn"; who: RichText; join: { label: string; busy: boolean }; onJoin: () => void; problem?: string }
  | { kind: "wrongAccount"; message: RichText; switchControl: ReactNode };

/** "Join Aarav & Meera's wedding" (design: "Join a wedding"). Pure presentation. */
export function JoinInviteView({
  shell,
  aside,
  eyebrow,
  title,
  body,
  canTitle,
  chips,
  note,
  actions,
  footnote,
}: {
  shell: AuthShellProps;
  aside: { eyebrow: string; names: string };
  eyebrow: string;
  title: string;
  body: RichText;
  canTitle: string;
  chips: string[];
  note: string;
  actions: JoinActions;
  footnote: string;
}) {
  return (
    <AuthShell {...shell} asideBody={<SaveTheDate eyebrow={aside.eyebrow} names={aside.names} lines={[]} />}>
      <p className="m-0 inline-block rounded-full bg-blush-tint px-3.5 py-1.5 text-[13px] font-semibold tracking-[0.06em] text-blush-label">
        {eyebrow}
      </p>
      <h1 className="m-0 mt-[18px] font-serif text-[clamp(2.25rem,6vw,2.875rem)] font-medium leading-[1.05]">{title}</h1>
      <p className="m-0 mt-3 text-base text-muted">
        <RichTextView parts={body} />
      </p>

      <div className="mt-6 rounded-[18px] border border-[#E2D8C6] bg-cream p-5">
        <p className="m-0 text-[13px] text-hint">{canTitle}</p>
        <ul className="m-0 mt-2.5 flex list-none flex-wrap gap-2 p-0 text-sm">
          {chips.map((chip) => (
            <li key={chip} className="rounded-full bg-sage-tint px-3 py-1.5">
              {chip}
            </li>
          ))}
        </ul>
        <p className="m-0 mt-3 text-[13px] text-hint">{note}</p>
      </div>

      <div className="mt-7 flex flex-col gap-3">
        {actions.kind === "signedOut" && (
          <>
            <Link href={actions.signUp.href} className={primaryButton}>
              {actions.signUp.label}
            </Link>
            <Link href={actions.signIn.href} className={secondaryButton}>
              {actions.signIn.label}
            </Link>
          </>
        )}
        {actions.kind === "signedIn" && (
          <>
            {actions.problem && (
              <div role="alert" className="flex gap-3 rounded-[14px] border border-alert-error-line bg-alert-error-bg p-4 text-sm text-alert-error-text">
                <AlertCircleIcon className="mt-px flex-none" />
                <span>{actions.problem}</span>
              </div>
            )}
            <p className="m-0 text-sm text-muted">
              <RichTextView parts={actions.who} />
            </p>
            <button
              type="button"
              className={primaryButton}
              aria-disabled={actions.join.busy || undefined}
              onClick={actions.join.busy ? undefined : actions.onJoin}
            >
              {actions.join.busy && <Spinner />}
              {actions.join.label}
            </button>
          </>
        )}
        {actions.kind === "wrongAccount" && (
          <>
            <div className="rounded-[14px] border border-alert-warn-line bg-alert-warn-bg p-4 text-sm text-alert-warn-text">
              <RichTextView parts={actions.message} />
            </div>
            <div>{actions.switchControl}</div>
          </>
        )}
      </div>
      <p className="m-0 mt-5 text-sm text-hint">{footnote}</p>
    </AuthShell>
  );
}
