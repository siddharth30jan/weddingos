import { RichTextView } from "../shared/RichTextView";
import { AlertCircleIcon, LockIcon, OfflineIcon } from "./icons";
import type { AlertMessage } from "./types";

const toneClasses = {
  error: "bg-alert-error-bg border-alert-error-line text-alert-error-text",
  warning: "bg-alert-warn-bg border-alert-warn-line text-alert-warn-text",
  neutral: "bg-alert-neutral-bg border-alert-neutral-line text-ink-soft",
} as const;

const icons = { alert: AlertCircleIcon, lock: LockIcon, offline: OfflineIcon } as const;

/** Banner above the form for problems that are not about one field. */
export function Alert({ tone, icon, title, body }: AlertMessage) {
  const IconComponent = icons[icon];
  return (
    <div role="alert" className={`mt-7 flex gap-3 rounded-[14px] border p-4 text-sm ${toneClasses[tone]}`}>
      <IconComponent className="mt-px flex-none" />
      <div>
        <strong className="font-semibold">{title}</strong>
        <br />
        <RichTextView parts={body} linkClassName="font-semibold text-current hover:text-current" />
      </div>
    </div>
  );
}
