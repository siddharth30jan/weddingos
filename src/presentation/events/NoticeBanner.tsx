import Link from "next/link";
import { CheckIcon } from "../auth/icons";
import type { Notice } from "./types";

/** Green confirmation after a save ("Sangeet added"), with an optional link and a close button. */
export function NoticeBanner(n: Notice) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-sage bg-sage-tint px-[18px] py-3.5 text-olive-deep">
      <span aria-hidden="true" className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-olive text-white">
        <CheckIcon size={16} />
      </span>
      <span className="min-w-0 flex-1">
        <strong className="font-semibold">{n.title}</strong> {n.body}
        {n.link && (
          <>
            {" "}
            <Link href={n.link.href} className="font-semibold">
              {n.link.label}
            </Link>
          </>
        )}
      </span>
      <button
        type="button"
        aria-label={n.dismissLabel}
        onClick={n.onDismiss}
        className="h-9 w-9 flex-none cursor-pointer rounded-full border-0 bg-transparent text-xl text-current hover:bg-sage-soft"
      >
        ×
      </button>
    </div>
  );
}
