"use client";

/** Outline pill button for signing out. Pure presentation. */
export function SignOutButton({ label, busy, onClick }: { label: string; busy: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-disabled={busy || undefined}
      className="cursor-pointer rounded-full border border-line-strong bg-cream px-6 py-3 text-[15px] font-medium text-ink transition-colors hover:border-olive aria-disabled:cursor-not-allowed aria-disabled:opacity-85"
    >
      {label}
    </button>
  );
}
