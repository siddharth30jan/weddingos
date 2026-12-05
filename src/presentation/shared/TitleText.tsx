import type { EmphasisTitle } from "./types";

/** Renders "<start> <em>emphasis</em> <end>" for headings. */
export function TitleText({ title, emphasisClassName = "" }: { title: EmphasisTitle; emphasisClassName?: string }) {
  return (
    <>
      {title.start}
      {title.emphasis && (
        <>
          {" "}
          <em className={emphasisClassName}>{title.emphasis}</em>
        </>
      )}
      {title.end && <> {title.end}</>}
    </>
  );
}
