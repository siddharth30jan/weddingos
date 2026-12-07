"use client";

import { useEffect, useRef } from "react";
import { RichTextView } from "../shared/RichTextView";
import { AlertCircleIcon, CheckIcon, LockIcon } from "../auth/icons";
import { InvitePanel } from "./InvitePanel";
import { PersonRowView, smallButton } from "./PersonRowView";
import type { MembersViewProps, RulesCardProps } from "./types";

const card = "min-w-0 rounded-[22px] border border-[#E6DCCB] bg-cream p-6";
const cardTitle = "m-0 font-serif text-[28px] font-semibold leading-[1.1]";
const primaryPill =
  "inline-flex h-[46px] cursor-pointer items-center gap-2 rounded-full border-0 bg-olive px-[22px] text-[15px] font-semibold text-white transition-colors hover:bg-olive-deep aria-disabled:cursor-not-allowed aria-disabled:opacity-85";

/** Members section of the dashboard (design: "Member invites" page). Pure presentation. */
export function MembersView(p: MembersViewProps) {
  const inviteButton = useRef<HTMLButtonElement>(null);
  // After the panel closes (Cancel, ×, Escape or a send), focus returns to "+ Invite someone".
  useEffect(() => {
    if (p.inviteFocusKey) inviteButton.current?.focus();
  }, [p.inviteFocusKey]);

  return (
    <div className="flex flex-col gap-[22px]">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="m-0 font-serif text-[clamp(2.25rem,5vw,2.75rem)] font-medium leading-[1.1]">{p.title}</h1>
          <p className="m-0 mt-1 text-muted">{p.subtitle}</p>
        </div>
        {p.invite && !p.panel && (
          <button
            ref={inviteButton}
            type="button"
            className={primaryPill}
            aria-disabled={p.invite.disabled || undefined}
            onClick={p.invite.disabled ? undefined : p.invite.onOpen}
          >
            + {p.invite.label}
          </button>
        )}
      </header>

      {p.panel && <InvitePanel {...p.panel} />}

      {/* Always mounted, so screen readers announce the message when it appears. */}
      <div role="status" aria-live="polite">
        {p.notice && (
          <div
            className={`flex items-center gap-3 rounded-2xl border px-[18px] py-3.5 ${
              p.notice.tone === "success"
                ? "border-sage bg-sage-tint text-olive-deep"
                : "border-alert-warn-line bg-alert-warn-bg text-alert-warn-text"
            }`}
          >
            <span
              aria-hidden="true"
              className={`flex h-7 w-7 flex-none items-center justify-center rounded-full text-white ${
                p.notice.tone === "success" ? "bg-olive" : "bg-alert-warn-icon"
              }`}
            >
              {p.notice.tone === "success" ? <CheckIcon size={16} /> : <AlertCircleIcon size={16} />}
            </span>
            <span className="min-w-0 flex-1">
              <strong className="font-semibold">{p.notice.title}</strong> {p.notice.body}
            </span>
            <button
              type="button"
              aria-label={p.notice.dismissLabel}
              onClick={p.notice.onDismiss}
              className="h-9 w-9 flex-none cursor-pointer rounded-full border-0 bg-transparent text-xl text-current hover:bg-sage-soft"
            >
              ×
            </button>
          </div>
        )}
      </div>

      {p.note && (
        <div className="flex items-center gap-3 rounded-2xl border border-[#E6DCCB] bg-cream px-[18px] py-3.5 text-sm text-muted">
          <span className="flex-none text-olive">
            <LockIcon size={18} />
          </span>
          {p.note}
        </div>
      )}

      {p.error && (
        <div role="alert" className="flex gap-3 rounded-[14px] border border-alert-error-line bg-alert-error-bg p-4 text-sm text-alert-error-text">
          <AlertCircleIcon className="mt-px flex-none" />
          <span>
            <RichTextView parts={p.error} linkClassName="font-semibold text-current hover:text-current" />
          </span>
        </div>
      )}

      <div className="flex flex-wrap items-start gap-[22px]">
        <div className="flex min-w-0 flex-[2_1_460px] flex-col gap-[22px]">
          <section className={card} aria-labelledby="admins-title">
            <h2 id="admins-title" className={cardTitle}>
              {p.admins.title}
            </h2>
            <p className="m-0 mb-1 mt-1.5 text-[13px] text-muted">{p.admins.lead}</p>
            <ul className="m-0 list-none p-0">
              {p.admins.rows.map((row) => (
                <PersonRowView key={row.id} row={row} />
              ))}
            </ul>
          </section>

          <section className={card} aria-labelledby="members-title">
            <h2 id="members-title" className={cardTitle}>
              {p.members.title}
            </h2>
            <p className="m-0 mb-1 mt-1.5 text-[13px] text-muted">{p.members.lead}</p>
            {p.members.rows.length ? (
              <ul className="m-0 list-none p-0">
                {p.members.rows.map((row) => (
                  <PersonRowView key={row.id} row={row} />
                ))}
              </ul>
            ) : (
              <p className="m-0 mt-3 text-[15px] text-hint">{p.members.empty}</p>
            )}
          </section>

          {p.pending && p.pending.rows.length > 0 && (
            <section className={`${card} border-[#E8C8BC] bg-blush-tint`} aria-labelledby="pending-title">
              <h2 id="pending-title" className={cardTitle}>
                {p.pending.title}
              </h2>
              <ul className="m-0 mt-1.5 list-none p-0">
                {p.pending.rows.map((row) => (
                  <PersonRowView key={row.id} row={row} />
                ))}
              </ul>
            </section>
          )}

          {p.leave && (
            <div
              role={p.leave.question ? "group" : undefined}
              aria-label={p.leave.question}
              className="flex flex-wrap items-center gap-2"
            >
              {p.leave.question && <span className="text-sm font-medium">{p.leave.question}</span>}
              {p.leave.actions.map((action, i) => (
                <button
                  key={action.label}
                  type="button"
                  autoFocus={Boolean(p.leave?.question) && i === 0}
                  className={smallButton[action.tone]}
                  aria-disabled={action.busy || undefined}
                  onClick={action.busy ? undefined : action.onClick}
                >
                  {action.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="min-w-0 flex-[1_1_300px] lg:sticky lg:top-6">
          <RulesCard {...p.rules} />
        </div>
      </div>
    </div>
  );
}

function RulesCard({ title, lead, canTitle, can, cantTitle, cant }: RulesCardProps) {
  return (
    <section className={card} aria-labelledby="rules-title">
      <h2 id="rules-title" className={cardTitle}>
        {title}
      </h2>
      <p className="m-0 mt-1.5 text-[13px] text-muted">{lead}</p>
      <p className="m-0 mt-4 text-[13px] font-semibold text-olive-text">{canTitle}</p>
      <ul className="m-0 mt-2 list-none p-0">
        {can.map((line) => (
          <li key={line} className="flex items-start gap-2.5 py-1.5 text-sm">
            <span className="mt-0.5 flex-none text-olive">
              <CheckIcon size={18} />
            </span>
            {line}
          </li>
        ))}
      </ul>
      <div className="mt-3.5 border-t border-[#E2D8C6] pt-3.5">
        <p className="m-0 text-[13px] font-semibold text-terracotta-text">{cantTitle}</p>
        <ul className="m-0 mt-2 list-none p-0">
          {cant.map((line) => (
            <li key={line} className="flex items-start gap-2.5 py-1.5 text-sm">
              <span aria-hidden="true" className="mt-[11px] h-0.5 w-3 flex-none rounded bg-terracotta-text" />
              {line}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
