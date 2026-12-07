"use client";

const styles = {
  pill: "cursor-pointer rounded-full border border-line-strong bg-cream px-6 py-3 text-[15px] font-medium text-ink transition-colors hover:border-olive",
  link: "cursor-pointer border-0 bg-transparent p-0 text-sm font-medium text-olive underline hover:text-olive-deep",
  onDark: "cursor-pointer border-0 bg-transparent p-0 text-sm font-medium text-on-deep underline hover:text-white",
} as const;

/** Sign-out control, as a pill button or an inline link. Pure presentation. */
export function SignOutButton({
  label,
  busy,
  onClick,
  variant = "pill",
}: {
  label: string;
  busy: boolean;
  onClick: () => void;
  variant?: keyof typeof styles;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-disabled={busy || undefined}
      className={`${styles[variant]} aria-disabled:cursor-not-allowed aria-disabled:opacity-85`}
    >
      {label}
    </button>
  );
}
