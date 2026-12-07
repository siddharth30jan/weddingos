"use client";

/** Other weddings this person is in, under the wedding card. Pure presentation. */
export function WeddingSwitcher({
  label,
  others,
  busyId,
  onSwitch,
}: {
  label: string;
  others: { id: string; title: string }[];
  busyId: string | null;
  onSwitch: (id: string) => void;
}) {
  return (
    <details className="mt-2 text-sm">
      <summary className="cursor-pointer text-on-deep underline hover:text-white">{label}</summary>
      <ul className="m-0 mt-2 flex list-none flex-col gap-1 p-0">
        {others.map((w) => (
          <li key={w.id}>
            <button
              type="button"
              aria-disabled={busyId !== null || undefined}
              onClick={busyId ? undefined : () => onSwitch(w.id)}
              className="w-full cursor-pointer rounded-lg border-0 bg-transparent px-2 py-1.5 text-left text-cream hover:bg-[#45532B] aria-disabled:cursor-not-allowed aria-disabled:opacity-70"
            >
              {w.title}
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
