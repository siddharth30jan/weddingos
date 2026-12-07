import type { PersonRow, PersonRowAction } from "./types";

const tints: Record<PersonRow["tint"], string> = {
  olive: "bg-olive text-white",
  blush: "bg-blush text-ink",
  terracotta: "bg-terracotta text-ink",
  gold: "bg-gold text-ink",
  sage: "bg-sage text-ink",
  pending: "border border-dashed border-[#8A8676] bg-cream text-muted",
};

export const smallButton = {
  neutral:
    "h-10 cursor-pointer rounded-full border border-line-strong bg-cream px-4 text-sm font-medium text-ink hover:border-olive aria-disabled:cursor-not-allowed aria-disabled:opacity-70",
  danger:
    "h-10 cursor-pointer rounded-full border-0 bg-transparent px-1.5 text-sm font-medium text-alert-error-text underline-offset-2 hover:underline aria-disabled:cursor-not-allowed aria-disabled:opacity-70",
} as const;

function ActionButton({ action, autoFocus }: { action: PersonRowAction; autoFocus?: boolean }) {
  return (
    <button
      // The confirm step replaces the button that was focused; move focus to its first button.
      autoFocus={autoFocus}
      type="button"
      className={smallButton[action.tone]}
      aria-label={action.ariaLabel}
      aria-disabled={action.busy || undefined}
      onClick={action.busy ? undefined : action.onClick}
    >
      {action.label}
    </button>
  );
}

/** One person in a list: avatar, name, detail, role tag and actions. */
export function PersonRowView({ row }: { row: PersonRow }) {
  return (
    <li className="flex flex-wrap items-center gap-3.5 border-b border-[#ECE3D3] py-3.5 last:border-b-0 last:pb-0">
      <span className="flex min-w-0 flex-[1_1_220px] items-center gap-3">
        <span
          aria-hidden="true"
          className={`flex h-10 w-10 flex-none items-center justify-center rounded-full font-semibold ${tints[row.tint]}`}
        >
          {row.initial}
        </span>
        <span className="min-w-0">
          <strong className="font-semibold">{row.name}</strong>
          {row.badge && (
            <span className="ml-1.5 rounded-full bg-sand px-2 py-px text-xs font-semibold text-sand-label">{row.badge}</span>
          )}
          <br />
          {row.warning ? (
            <span className="text-[13px] font-medium text-alert-error-text">{row.warning}</span>
          ) : (
            <span className="break-words text-[13px] text-muted">{row.detail}</span>
          )}
        </span>
      </span>
      {row.tag && (
        <span
          className={`rounded-full px-3 py-1 text-[13px] font-semibold ${
            row.tag.tone === "admin" ? "bg-olive text-white" : "bg-sage-tint text-olive-text"
          }`}
        >
          {row.tag.label}
        </span>
      )}
      {row.confirm ? (
        <span role="group" aria-label={row.confirm.question} className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium">{row.confirm.question}</span>
          <ActionButton action={row.confirm.confirm} autoFocus />
          <ActionButton action={row.confirm.cancel} />
        </span>
      ) : (
        row.actions.map((action) => <ActionButton key={action.label} action={action} />)
      )}
    </li>
  );
}
