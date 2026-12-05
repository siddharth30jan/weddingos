import Link from "next/link";
import type { RichText } from "./types";

/** Renders a sentence made of text, bold text, links and inline buttons. */
export function RichTextView({ parts, linkClassName = "font-semibold" }: { parts: RichText; linkClassName?: string }) {
  return (
    <>
      {parts.map((part, i) => {
        if (typeof part === "string") return <span key={i}>{part}</span>;
        if ("strong" in part)
          return (
            <strong key={i} className="font-semibold text-ink">
              {part.strong}
            </strong>
          );
        if ("href" in part)
          return (
            <Link key={i} href={part.href} className={linkClassName}>
              {part.label}
            </Link>
          );
        return (
          <button
            key={i}
            type="button"
            onClick={part.onClick}
            className={`cursor-pointer border-0 bg-transparent p-0 underline ${linkClassName}`}
          >
            {part.label}
          </button>
        );
      })}
    </>
  );
}
