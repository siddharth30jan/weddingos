"use client";

import Link from "next/link";
import { useState, type Ref } from "react";
import { RichTextView } from "../shared/RichTextView";
import { AlertCircleIcon, EyeIcon, EyeOffIcon } from "./icons";
import type { FormField } from "./types";

const inputBase =
  "h-[52px] w-full rounded-xl border px-4 text-base text-ink placeholder:text-muted/80 aria-disabled:cursor-not-allowed aria-disabled:bg-cream aria-disabled:text-muted";
const inputNormal = "border-line bg-white aria-disabled:bg-cream";
const inputInvalid = "border-[1.5px] border-danger bg-danger-tint";

/**
 * One labelled input with its hint or error.
 * Holds only visual state: whether a password is shown.
 */
export function Field({
  field,
  formId,
  inputRef,
  onChange,
}: {
  field: FormField;
  formId: string;
  inputRef: Ref<HTMLInputElement>;
  onChange: (value: string) => void;
}) {
  const [revealed, setRevealed] = useState(false);
  const id = `${formId}-${field.name}`;
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const hasError = Boolean(field.error?.length);
  const describedBy = hasError ? errorId : field.hint ? hintId : undefined;
  const canReveal = field.type === "password" && field.revealLabels && !field.disabled;
  const type = field.type === "password" && revealed && canReveal ? "text" : field.type;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-ink">
          {field.label}
          {field.optionalLabel && <span className="ml-1.5 text-[13px] font-normal text-hint">{field.optionalLabel}</span>}
        </label>
        {field.labelAside && (
          <Link href={field.labelAside.href} className="text-sm">
            {field.labelAside.label}
          </Link>
        )}
      </div>

      <div className="relative">
        <input
          ref={inputRef}
          id={id}
          name={field.name}
          type={type}
          value={field.value}
          placeholder={field.placeholder}
          autoComplete={field.autoComplete}
          readOnly={field.disabled}
          aria-disabled={field.disabled || undefined}
          aria-invalid={hasError || undefined}
          aria-describedby={describedBy}
          spellCheck={field.type === "text" ? undefined : false}
          autoCapitalize={field.type === "text" ? "words" : "none"}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputBase} ${hasError ? inputInvalid : inputNormal} ${canReveal ? "pr-[52px]" : ""}`}
        />
        {canReveal && field.revealLabels && (
          <button
            type="button"
            onClick={() => setRevealed((r) => !r)}
            aria-label={field.revealLabels.show}
            aria-pressed={revealed}
            aria-controls={id}
            className="absolute right-1 top-1 flex h-11 w-11 cursor-pointer items-center justify-center rounded-[10px] border-0 bg-transparent text-muted hover:text-ink"
          >
            {revealed ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        )}
      </div>

      {hasError && field.error ? (
        <p id={errorId} className="m-0 flex items-start gap-1.5 text-[13px] text-danger">
          <AlertCircleIcon size={16} className="mt-0.5 flex-none" />
          <span>
            <RichTextView parts={field.error} linkClassName="font-semibold text-danger underline hover:text-danger" />
          </span>
        </p>
      ) : (
        field.hint && (
          <p id={hintId} className="m-0 text-[13px] text-hint">
            {field.hint}
          </p>
        )
      )}
    </div>
  );
}
